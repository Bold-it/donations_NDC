import { describe, expect, it, vi } from 'vitest';

import {
  checkArkeselBalance,
  generateArkeselOtp,
  sendArkeselSms,
  subscribeArkeselContact,
  verifyArkeselOtp,
} from '@/lib/arkesel-api';
import { isPhoneLike, normalizeGhanaPhone } from '@/services/mock-api';

describe('Ghana phone helpers & Arkesel SMS integration', () => {
  it('normalizes Ghanaian and international phone numbers to E.164', () => {
    expect(normalizeGhanaPhone('024 123 4567')).toBe('+233241234567');
    expect(normalizeGhanaPhone('233501234567')).toBe('+233501234567');
    expect(normalizeGhanaPhone('+233 20 987 6543')).toBe('+233209876543');
    expect(isPhoneLike('024 123 4567')).toBe(true);
    expect(isPhoneLike('akosua@example.com')).toBe(false);
  });

  it('falls back cleanly to demo mode when ARKESEL_API_KEY is absent', async () => {
    const sms = await sendArkeselSms({ phone: '024 123 4567', message: 'Hello NDC' });
    expect(sms.ok).toBe(true);
    expect(sms.mode).toBe('demo');
    expect(sms.recipient).toBe('+233241234567');

    const bal = await checkArkeselBalance({});
    expect(bal.ok).toBe(true);
    expect(bal.mode).toBe('demo');

    const sub = await subscribeArkeselContact({ phone: '024 123 4567', firstName: 'Akosua' });
    expect(sub.ok).toBe(true);
    expect(sub.mode).toBe('demo');

    const otp = await generateArkeselOtp({ phone: '024 123 4567' });
    expect(otp.ok).toBe(true);
    expect(otp.mode).toBe('demo');

    const verified = await verifyArkeselOtp({ phone: '024 123 4567', code: '123456' });
    expect(verified.verified).toBe(true);
    expect(verified.mode).toBe('demo');
  });

  it('calls Arkesel v1 send-sms and scheduled send-sms endpoints with api_key, to, from, and sms', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ code: 'ok', message: 'Successfully Sent' }), { status: 200 }),
    ) as unknown as typeof fetch;

    const result = await sendArkeselSms({
      phone: '024 123 4567',
      message: 'Thank you for donating!',
      schedule: '12-12-2026 09:00 AM',
      apiKey: 'test-arkesel-key',
      senderId: 'NDC Ghana ExtraLong',
      fetchImpl: fetchMock,
    });

    expect(result.ok).toBe(true);
    expect(result.mode).toBe('live');

    const calledUrl = new URL((fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[0]![0] as string);
    expect(`${calledUrl.origin}${calledUrl.pathname}`).toBe('https://sms.arkesel.com/sms/api');
    expect(calledUrl.searchParams.get('action')).toBe('send-sms');
    expect(calledUrl.searchParams.get('api_key')).toBe('test-arkesel-key');
    expect(calledUrl.searchParams.get('to')).toBe('233241234567');
    expect(calledUrl.searchParams.get('from')).toBe('NDC Ghana E');
    expect(calledUrl.searchParams.get('sms')).toBe('Thank you for donating!');
    expect(calledUrl.searchParams.get('schedule')).toBe('12-12-2026 09:00 AM');
  });

  it('calls Arkesel check-balance and contacts subscribe-us endpoints', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ balance: 4, user: 'Moses Nyarko', country: 'Ghana' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: 'success', message: 'Contact added' }), { status: 200 }),
      ) as unknown as typeof fetch;

    const bal = await checkArkeselBalance({ apiKey: 'test-arkesel-key', fetchImpl: fetchMock });
    expect(bal.ok).toBe(true);
    expect(bal.balance).toBe(4);
    expect(bal.user).toBe('Moses Nyarko');

    const sub = await subscribeArkeselContact({
      phone: '050 222 3333',
      firstName: 'Akosua',
      lastName: 'Mensah',
      email: 'akosua@example.com',
      phoneBook: 'NDC Supporters',
      apiKey: 'test-arkesel-key',
      fetchImpl: fetchMock,
    });
    expect(sub.ok).toBe(true);
    expect(sub.mode).toBe('live');

    const contactUrl = new URL((fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[1]![0] as string);
    expect(`${contactUrl.origin}${contactUrl.pathname}`).toBe('https://sms.arkesel.com/contacts/api');
    expect(contactUrl.searchParams.get('action')).toBe('subscribe-us');
    expect(contactUrl.searchParams.get('phone_book')).toBe('NDC Supporters');
    expect(contactUrl.searchParams.get('phone_number')).toBe('233502223333');
    expect(contactUrl.searchParams.get('first_name')).toBe('Akosua');
  });

  it('generates and verifies stateless HMAC OTP codes via Arkesel SMS', async () => {
    let sentCode = '';
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const text = url.searchParams.get('sms') ?? '';
      const match = text.match(/\b(\d{6})\b/);
      sentCode = match?.[1] ?? '';
      return new Response('Successfully Sent', { status: 200 });
    }) as unknown as typeof fetch;

    const sent = await generateArkeselOtp({
      phone: '050 222 3333',
      apiKey: 'test-arkesel-key',
      senderId: 'NDC Ghana',
      fetchImpl: fetchMock,
    });
    expect(sent.ok).toBe(true);
    expect(sent.mode).toBe('live');
    expect(sent.challengeToken).toBeTruthy();
    expect(sentCode).toMatch(/^\d{6}$/);

    const okVerify = await verifyArkeselOtp({
      phone: '050 222 3333',
      code: sentCode,
      challengeToken: sent.challengeToken!,
      apiKey: 'test-arkesel-key',
    });
    expect(okVerify.verified).toBe(true);

    const badVerify = await verifyArkeselOtp({
      phone: '050 222 3333',
      code: '000000',
      challengeToken: sent.challengeToken!,
      apiKey: 'test-arkesel-key',
    });
    expect(badVerify.verified).toBe(false);
  });
});
