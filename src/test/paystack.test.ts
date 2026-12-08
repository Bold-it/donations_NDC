import { describe, expect, it } from 'vitest';

import { PAYSTACK_CHECKOUT_URL, buildPaystackUrl } from '@/services/mock-api';

describe('buildPaystackUrl', () => {
  it('uses the configured Paystack checkout URL as its base', () => {
    const url = new URL(buildPaystackUrl({ amount: 100, name: '', email: '' }));
    expect(`${url.origin}${url.pathname}`).toBe(PAYSTACK_CHECKOUT_URL);
    expect(url.searchParams.get('amount')).toBe('100');
  });

  it('prefills amount, first_name, last_name, and email when provided', () => {
    const url = new URL(
      buildPaystackUrl({
        amount: 204,
        name: 'Akosua Mensah Boateng',
        email: 'akosua@example.com',
      }),
    );
    expect(url.searchParams.get('amount')).toBe('204');
    expect(url.searchParams.get('first_name')).toBe('Akosua');
    expect(url.searchParams.get('last_name')).toBe('Mensah Boateng');
    expect(url.searchParams.get('email')).toBe('akosua@example.com');
  });

  it('omits first_name, last_name, and email when blank', () => {
    const url = new URL(buildPaystackUrl({ amount: 50, name: '   ', email: '  ' }));
    expect(url.searchParams.get('amount')).toBe('50');
    expect(url.searchParams.has('first_name')).toBe(false);
    expect(url.searchParams.has('last_name')).toBe(false);
    expect(url.searchParams.has('email')).toBe(false);
  });
});
