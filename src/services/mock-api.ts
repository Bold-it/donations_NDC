import { z } from 'zod';

export const presets = [20, 50, 100, 200, 500] as const;
export const regions = ['Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'];
export interface Campaign { id: string; title: string; region: string; category: string; raised: number; goal: number; donors: number; description: string; status: 'Active' | 'Completed'; }
export const campaigns: Campaign[] = [
  { id: 'grassroots', title: 'Stronger communities. Together.', region: 'Greater Accra', category: 'Grassroots organising', raised: 184250, goal: 250000, donors: 1248, description: 'Help local volunteers bring communities together, listen to their priorities, and make every voice count.', status: 'Active' },
  { id: 'youth', title: 'A new generation of possibility.', region: 'Ashanti', category: 'Youth participation', raised: 96500, goal: 150000, donors: 682, description: 'Support leadership workshops and opportunities for young Ghanaians to participate in civic life.', status: 'Active' },
  { id: 'every-voice', title: 'Every voice. Every community.', region: 'Northern', category: 'Community outreach', raised: 67800, goal: 100000, donors: 493, description: 'Bring civic education and community conversations to places too often left out.', status: 'Active' },
  { id: 'volta', title: 'Listening across the Volta.', region: 'Volta', category: 'Community outreach', raised: 80000, goal: 80000, donors: 540, description: 'A completed community listening programme across the Volta region.', status: 'Completed' },
];
export interface Donation { id: string; name: string; amount: number; date: string; method: string; status: 'Successful' | 'Pending' | 'Failed'; region: string; }
export const donations: Donation[] = [
  { id: 'NDC-2026-1048', name: 'Akosua M. (demo)', amount: 100, date: '24 Nov 2026', method: 'MTN MoMo', status: 'Successful', region: 'Greater Accra' },
  { id: 'NDC-2026-1047', name: 'Kwame A. (demo)', amount: 500, date: '24 Nov 2026', method: 'Card', status: 'Successful', region: 'Ashanti' },
  { id: 'NDC-2026-1046', name: 'Anonymous', amount: 50, date: '23 Nov 2026', method: 'Telecel Cash', status: 'Pending', region: 'Volta' },
  { id: 'NDC-2026-1045', name: 'Abena K. (demo)', amount: 200, date: '23 Nov 2026', method: 'MTN MoMo', status: 'Failed', region: 'Central' },
];
export const series = [{month:'Jun', total:120000}, {month:'Jul',total:185000}, {month:'Aug',total:161000}, {month:'Sep',total:254000}, {month:'Oct',total:310000}, {month:'Nov',total:428650}];
export const allocation = [{name:'Community organising',value:45}, {name:'Civic education',value:30}, {name:'Youth participation',value:15}, {name:'Operations & accountability',value:10}];
export const donorSchema = z.object({ name: z.string().min(2, 'Please enter your name (at least 2 letters).'), phone: z.string().regex(/^\+?[0-9\s-]{9,15}$/, 'Enter a valid phone number, for example 024 000 0000.'), email: z.union([z.literal(''), z.email('Please enter a valid email address.')]), eligible: z.literal(true, { error: 'Please confirm the declaration to continue.' }) });
export function feeFor(amount: number) { return Math.round(amount * 0.02 * 100) / 100; }
export function giftTotal(amount: number, cover: boolean) { return amount + (cover ? feeFor(amount) : 0); }
export function convertGift(amount: number, currency: string) { const rates: Record<string, number> = { GHS: 1, USD: 0.067, GBP: 0.053, EUR: 0.062 }; return Math.round(amount * (rates[currency] ?? 1) * 100) / 100; }
export function detectNetwork(phone: string) { const value = phone.replace(/\D/g, '').replace(/^233/, '0'); if (/^(020|050)/.test(value)) return 'Telecel Cash'; if (/^(026|027|056|057)/.test(value)) return 'AirtelTigo Money'; return 'MTN MoMo'; }
export const PAYSTACK_CHECKOUT_URL = 'https://paystack.shop/pay/i7k9nhia99';

/** Build a prefilled Paystack checkout URL for the given donor gift details. */
export function buildPaystackUrl({ amount, name, email }: { amount: number; name: string; email: string }): string {
  const url = new URL(PAYSTACK_CHECKOUT_URL);
  if (Number.isFinite(amount) && amount > 0) {
    url.searchParams.set('amount', String(Math.round(amount * 100) / 100));
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (first) {
    url.searchParams.set('first_name', first);
    const rest = parts.slice(1).join(' ');
    if (rest) url.searchParams.set('last_name', rest);
  }
  const cleanEmail = email.trim();
  if (cleanEmail) {
    url.searchParams.set('email', cleanEmail);
  }
  return url.toString();
}

export const mockApi = {
  async campaigns(): Promise<Campaign[]> { await new Promise(resolve => setTimeout(resolve, 350)); return campaigns; },
  async donations(): Promise<Donation[]> { await new Promise(resolve => setTimeout(resolve, 250)); return donations; },
};
export const money = (amount: number) => new Intl.NumberFormat('en-GH', { maximumFractionDigits: 0 }).format(amount);