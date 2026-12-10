import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { normalizeGhanaPhone } from '@/services/mock-api';

export type SmsDeliveryResult = {
  ok: boolean;
  mode: 'live' | 'demo';
  recipient: string;
  providerMessage: string;
  challengeToken?: string;
};

export type SmsBalanceResult = {
  ok: boolean;
  mode: 'live' | 'demo';
  balance?: number;
  user?: string;
  country?: string;
  providerMessage: string;
};

export type ContactSubscribeResult = {
  ok: boolean;
  mode: 'live' | 'demo';
  recipient: string;
  phoneBook: string;
  providerMessage: string;
};

export type OtpVerifyResult = {
  ok: boolean;
  verified: boolean;
  mode: 'live' | 'demo';
  providerMessage: string;
};

const ARKESEL_V1_SMS_URL = 'https://sms.arkesel.com/sms/api';
const ARKESEL_V1_CONTACTS_URL = 'https://sms.arkesel.com/contacts/api';
const OTP_TTL_MS = 5 * 60 * 1000;

function cleanSenderId(senderId?: string): string {
  const trimmed = (senderId ?? '').trim();
  return (trimmed || 'NDC Ghana').slice(0, 11);
}

/** Format normalized E.164 phone for Arkesel v1 query params (digits without '+'). */
function toArkeselNumber(phone: string): string {
  return normalizeGhanaPhone(phone).replace(/^\+/, '');
}

function parseArkeselResponse(raw: string): { code?: string; status?: string; message?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed) as { code?: string; status?: string; message?: string };
  } catch {
    return { message: trimmed };
  }
}

function isArkeselOk(parsed: { code?: string; status?: string; message?: string }, okHttp: boolean): boolean {
  if (!okHttp) return false;
  const code = parsed.code?.toLowerCase();
  const status = parsed.status?.toLowerCase();
  const msg = parsed.message?.toLowerCase() ?? '';
  return (
    code === 'ok' ||
    code === '1000' ||
    status === 'success' ||
    status === 'ok' ||
    msg.includes('successfully sent') ||
    msg.includes('success')
  );
}

/** Send (or schedule) a plain-text SMS via Arkesel's SMS API, or simulate in demo mode when no API key is configured. */
export async function sendArkeselSms({
  phone,
  message,
  schedule,
  apiKey,
  senderId,
  fetchImpl = fetch,
}: {
  phone: string;
  message: string;
  schedule?: string;
  apiKey?: string;
  senderId?: string;
  fetchImpl?: typeof fetch;
}): Promise<SmsDeliveryResult> {
  const e164 = normalizeGhanaPhone(phone);
  const to = toArkeselNumber(phone);
  if (e164.length < 10) {
    return {
      ok: false,
      mode: apiKey?.trim() ? 'live' : 'demo',
      recipient: phone,
      providerMessage: 'Enter a valid phone number (e.g. 024 000 0000).',
    };
  }

  const key = apiKey?.trim();
  if (!key) {
    const schedNote = schedule?.trim() ? ` (scheduled for ${schedule.trim()})` : '';
    return {
      ok: true,
      mode: 'demo',
      recipient: e164,
      providerMessage: `Demo mode — simulated SMS to ${e164}${schedNote}. Set ARKESEL_API_KEY for live delivery.`,
    };
  }

  const url = new URL(ARKESEL_V1_SMS_URL);
  url.searchParams.set('action', 'send-sms');
  url.searchParams.set('api_key', key);
  url.searchParams.set('to', to);
  url.searchParams.set('from', cleanSenderId(senderId));
  url.searchParams.set('sms', message.trim());
  if (schedule?.trim()) {
    url.searchParams.set('schedule', schedule.trim());
  }

  const res = await fetchImpl(url.toString(), { method: 'GET' });
  const parsed = parseArkeselResponse(await res.text());
  const ok = isArkeselOk(parsed, res.ok);
  return {
    ok,
    mode: 'live',
    recipient: e164,
    providerMessage: ok
      ? schedule?.trim()
        ? `SMS scheduled via Arkesel for ${e164} (${schedule.trim()}).`
        : `SMS sent via Arkesel to ${e164}.`
      : parsed.message || `Arkesel returned status ${res.status}.`,
  };
}

/** Check Arkesel account SMS balance using action=check-balance. */
export async function checkArkeselBalance({
  apiKey,
  fetchImpl = fetch,
}: {
  apiKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<SmsBalanceResult> {
  const key = apiKey?.trim();
  if (!key) {
    return {
      ok: true,
      mode: 'demo',
      providerMessage: 'Demo mode — set ARKESEL_API_KEY to check your live Arkesel balance.',
    };
  }

  const url = new URL(ARKESEL_V1_SMS_URL);
  url.searchParams.set('action', 'check-balance');
  url.searchParams.set('api_key', key);
  url.searchParams.set('response', 'json');

  const res = await fetchImpl(url.toString(), { method: 'GET' });
  const data = (await res.json().catch(() => ({}))) as {
    balance?: number;
    user?: string;
    country?: string;
    message?: string;
  };
  const ok = res.ok && typeof data.balance === 'number';
  return {
    ok,
    mode: 'live',
    ...(typeof data.balance === 'number' ? { balance: data.balance } : {}),
    ...(data.user ? { user: data.user } : {}),
    ...(data.country ? { country: data.country } : {}),
    providerMessage: ok
      ? `Arkesel balance: ${data.balance} SMS (${data.user ?? 'Account'} · ${data.country ?? 'Ghana'}).`
      : data.message || `Could not fetch balance (status ${res.status}).`,
  };
}

/** Subscribe a consenting supporter to an Arkesel contact list via action=subscribe-us. */
export async function subscribeArkeselContact({
  phone,
  firstName,
  lastName,
  email,
  phoneBook = 'NDC Supporters',
  apiKey,
  fetchImpl = fetch,
}: {
  phone: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneBook?: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<ContactSubscribeResult> {
  const e164 = normalizeGhanaPhone(phone);
  const phoneNumber = toArkeselNumber(phone);
  const book = phoneBook.trim() || 'NDC Supporters';
  if (e164.length < 10) {
    return {
      ok: false,
      mode: apiKey?.trim() ? 'live' : 'demo',
      recipient: phone,
      phoneBook: book,
      providerMessage: 'Enter a valid phone number to save to the SMS list.',
    };
  }

  const key = apiKey?.trim();
  if (!key) {
    return {
      ok: true,
      mode: 'demo',
      recipient: e164,
      phoneBook: book,
      providerMessage: `Demo mode — ${e164} saved to "${book}" list.`,
    };
  }

  const url = new URL(ARKESEL_V1_CONTACTS_URL);
  url.searchParams.set('action', 'subscribe-us');
  url.searchParams.set('api_key', key);
  url.searchParams.set('phone_book', book);
  url.searchParams.set('phone_number', phoneNumber);
  if (firstName?.trim()) url.searchParams.set('first_name', firstName.trim());
  if (lastName?.trim()) url.searchParams.set('last_name', lastName.trim());
  if (email?.trim()) url.searchParams.set('email', email.trim());

  const res = await fetchImpl(url.toString(), { method: 'GET' });
  const parsed = parseArkeselResponse(await res.text());
  const ok = isArkeselOk(parsed, res.ok);
  return {
    ok,
    mode: 'live',
    recipient: e164,
    phoneBook: book,
    providerMessage: ok
      ? `Saved ${e164} to Arkesel contact list "${book}".`
      : parsed.message || `Could not save contact (status ${res.status}).`,
  };
}

function signOtpChallenge(recipient: string, code: string, expiresAt: number, secret: string): string {
  const payload = `${recipient}.${code}.${expiresAt}`;
  const mac = createHmac('sha256', secret).update(payload).digest('hex');
  return `${expiresAt}.${mac}`;
}

/** Generate a 6-digit OTP and send it via Arkesel SMS, returning a stateless signed challenge token. */
export async function generateArkeselOtp({
  phone,
  apiKey,
  senderId,
  fetchImpl = fetch,
}: {
  phone: string;
  apiKey?: string;
  senderId?: string;
  fetchImpl?: typeof fetch;
}): Promise<SmsDeliveryResult> {
  const e164 = normalizeGhanaPhone(phone);
  if (e164.length < 10) {
    return {
      ok: false,
      mode: apiKey?.trim() ? 'live' : 'demo',
      recipient: phone,
      providerMessage: 'Enter a valid phone number (e.g. 024 000 0000).',
    };
  }

  const key = apiKey?.trim();
  if (!key) {
    return {
      ok: true,
      mode: 'demo',
      recipient: e164,
      providerMessage: `Demo OTP ready for ${e164}. Enter any 6 digits (set ARKESEL_API_KEY for live SMS OTP).`,
    };
  }

  const code = String(randomInt(100000, 1000000));
  const expiresAt = Date.now() + OTP_TTL_MS;
  const challengeToken = signOtpChallenge(e164, code, expiresAt, key);
  const sent = await sendArkeselSms({
    phone: e164,
    message: `Your NDC Donation Platform code is ${code}. Valid for 5 minutes.`,
    apiKey: key,
    ...(senderId !== undefined ? { senderId } : {}),
    fetchImpl,
  });

  if (!sent.ok) {
    return sent;
  }

  return {
    ok: true,
    mode: 'live',
    recipient: e164,
    challengeToken,
    providerMessage: `6-digit SMS code sent via Arkesel to ${e164}.`,
  };
}

/** Verify a 6-digit SMS OTP against the stateless signed challenge token (or accept any 6 digits in demo mode). */
export async function verifyArkeselOtp({
  phone,
  code,
  challengeToken,
  apiKey,
}: {
  phone: string;
  code: string;
  challengeToken?: string;
  apiKey?: string;
}): Promise<OtpVerifyResult> {
  const e164 = normalizeGhanaPhone(phone);
  const key = apiKey?.trim();
  if (!key) {
    const valid = /^\d{6}$/.test(code);
    return {
      ok: valid,
      verified: valid,
      mode: 'demo',
      providerMessage: valid ? 'Demo OTP verified.' : 'Enter a 6-digit code.',
    };
  }

  if (!challengeToken || !/^\d{6}$/.test(code.trim())) {
    return {
      ok: false,
      verified: false,
      mode: 'live',
      providerMessage: 'Invalid or expired verification code.',
    };
  }

  const [expRaw, sigHex] = challengeToken.split('.');
  const expiresAt = Number(expRaw);
  if (!expRaw || !sigHex || !Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return {
      ok: false,
      verified: false,
      mode: 'live',
      providerMessage: 'Verification code expired. Please request a new code.',
    };
  }

  const expectedToken = signOtpChallenge(e164, code.trim(), expiresAt, key);
  const expectedSig = expectedToken.split('.')[1] ?? '';
  const a = Buffer.from(sigHex, 'hex');
  const b = Buffer.from(expectedSig, 'hex');
  const verified = a.length === b.length && timingSafeEqual(a, b);

  return {
    ok: verified,
    verified,
    mode: 'live',
    providerMessage: verified ? 'Phone number verified.' : 'Invalid verification code.',
  };
}
