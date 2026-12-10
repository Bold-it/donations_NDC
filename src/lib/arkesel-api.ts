import { normalizeGhanaPhone } from '@/services/mock-api';

export type SmsDeliveryResult = {
  ok: boolean;
  mode: 'live' | 'demo';
  recipient: string;
  providerMessage: string;
};

export type OtpVerifyResult = {
  ok: boolean;
  verified: boolean;
  mode: 'live' | 'demo';
  providerMessage: string;
};

const ARKESEL_SMS_URL = 'https://sms.arkesel.com/api/v2/sms/send';
const ARKESEL_OTP_GENERATE_URL = 'https://sms.arkesel.com/api/otp/generate';
const ARKESEL_OTP_VERIFY_URL = 'https://sms.arkesel.com/api/otp/verify';

function cleanSenderId(senderId?: string): string {
  const trimmed = (senderId ?? '').trim();
  return (trimmed || 'NDC Ghana').slice(0, 11);
}

/** Send an SMS message via Arkesel API v2, falling back cleanly to demo mode if no API key is configured. */
export async function sendArkeselSms({
  phone,
  message,
  apiKey,
  senderId,
  fetchImpl = fetch,
}: {
  phone: string;
  message: string;
  apiKey?: string;
  senderId?: string;
  fetchImpl?: typeof fetch;
}): Promise<SmsDeliveryResult> {
  const recipient = normalizeGhanaPhone(phone);
  if (recipient.length < 10) {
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
      recipient,
      providerMessage: `Demo mode — simulated SMS to ${recipient}. Set ARKESEL_API_KEY for live delivery.`,
    };
  }

  const res = await fetchImpl(ARKESEL_SMS_URL, {
    method: 'POST',
    headers: {
      'api-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      sender: cleanSenderId(senderId),
      message: message.trim(),
      recipients: [recipient],
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as { status?: string; message?: string };
  const ok = res.ok && payload.status === 'success';
  return {
    ok,
    mode: 'live',
    recipient,
    providerMessage: ok
      ? `SMS sent via Arkesel to ${recipient}.`
      : payload.message || `Arkesel returned status ${res.status}.`,
  };
}

/** Generate and send a 6-digit SMS OTP via Arkesel, or fall back to demo mode when no API key is set. */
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
  const recipient = normalizeGhanaPhone(phone);
  if (recipient.length < 10) {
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
      recipient,
      providerMessage: `Demo OTP ready for ${recipient}. Enter any 6 digits (set ARKESEL_API_KEY for live SMS OTP).`,
    };
  }

  const res = await fetchImpl(ARKESEL_OTP_GENERATE_URL, {
    method: 'POST',
    headers: {
      'api-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      expiry: 5,
      length: 6,
      medium: 'sms',
      message: 'Your NDC Donation Platform code is %otp_code%. Valid for 5 minutes.',
      number: recipient,
      sender_id: cleanSenderId(senderId),
      type: 'numeric',
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
  const ok = res.ok && payload.code === '1000';
  return {
    ok,
    mode: 'live',
    recipient,
    providerMessage: ok
      ? `6-digit SMS code sent via Arkesel to ${recipient}.`
      : payload.message || `Arkesel OTP failed (status ${res.status}).`,
  };
}

/** Verify a 6-digit SMS OTP via Arkesel, or accept any 6 digits in demo mode. */
export async function verifyArkeselOtp({
  phone,
  code,
  apiKey,
  fetchImpl = fetch,
}: {
  phone: string;
  code: string;
  apiKey?: string;
  fetchImpl?: typeof fetch;
}): Promise<OtpVerifyResult> {
  const recipient = normalizeGhanaPhone(phone);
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

  const res = await fetchImpl(ARKESEL_OTP_VERIFY_URL, {
    method: 'POST',
    headers: {
      'api-key': key,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      number: recipient,
      code: code.trim(),
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
  const verified = res.ok && payload.code === '1100';
  return {
    ok: verified,
    verified,
    mode: 'live',
    providerMessage: verified
      ? 'Phone number verified.'
      : payload.message || 'Invalid or expired verification code.',
  };
}
