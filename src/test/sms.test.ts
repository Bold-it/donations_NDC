import { describe, expect, it, vi } from 'vitest';

import { generateArkeselOtp, sendArkeselSms, verifyArkeselOtp } from '@/lib/arkesel-api';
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

    const otp = await generateArkeselOtp({ phone: '024 123 4567' });
    expect(otp.ok).toBe(true);
    expect(otp.mode).toBe('demo');

    const verified = await verifyArkeselOtp({ phone: '024 123 4567', code: '123456' });
    expect(verified.verified).toBe(true);
    expect(verified.mode).toBe('demo');
  });

  it('calls Arkesel SMS v2 endpoint with api-key header and normalized recipient when configured', async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ status: 'success', data: [] }), { status: 200 }),
    ) as unknown as typeof fetch;

    const result = await sendArkeselSms({
      phone: '024 123 4567',
      message: 'Thank you for donating!',
      apiKey: 'test-arkesel-key',
      senderId: 'NDC Ghana ExtraLong',
      fetchImpl: fetchMock,
    });

    expect(result.ok).toBe(true);
    expect(result.mode).toBe('live');
    expect(fetchMock).toHaveBeenCalledWith('https://sms.arkesel.com/api/v2/sms/send', {
      method: 'POST',
      headers: {
        'api-key': 'test-arkesel-key',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: 'NDC Ghana E',
        message: 'Thank you for donating!',
        recipients: ['+233241234567'],
      }),
    });
  });

  it('calls Arkesel OTP generate (code 1000) and verify (code 1100) endpoints when configured', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: '1000', message: 'Successful' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: '1100', message: 'Successful' }), { status: 200 }),
      ) as unknown as typeof fetch;

    const sent = await generateArkeselOtp({
      phone: '050 222 3333',
      apiKey: 'test-arkesel-key',
      senderId: 'NDC Ghana',
      fetchImpl: fetchMock,
    });
    expect(sent.ok).toBe(true);
    expect(sent.mode).toBe('live');

    const verified = await verifyArkeselOtp({
      phone: '050 222 3333',
      code: '482910',
      apiKey: 'test-arkesel-key',
      fetchImpl: fetchMock,
    });
    expect(verified.verified).toBe(true);
    expect(verified.mode).toBe('live');
  });
});
