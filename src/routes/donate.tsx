import { createFileRoute } from '@tanstack/react-router';
import { DonationFlow } from '@/features/donation';
export const Route = createFileRoute('/donate')({
  head: () => ({ meta: [{ title: 'Donate · NDC Donation Platform' }, { name: 'description', content: 'A secure, simple three-step demo donation flow.' }, { property: 'og:title', content: 'Donate · NDC Donation Platform' }, { property: 'og:description', content: 'A secure, simple three-step demo donation flow.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }),
  validateSearch: (s: Record<string, unknown>): { amount?: number; frequency?: string; designation?: string; demo?: number } => ({
    ...(typeof s['amount'] === 'number' && Number.isFinite(s['amount']) ? { amount: s['amount'] } : typeof s['amount'] === 'string' && s['amount'].trim() !== '' && Number.isFinite(Number(s['amount'])) ? { amount: Number(s['amount']) } : {}),
    ...(typeof s['frequency'] === 'string' ? { frequency: s['frequency'] } : {}),
    ...(typeof s['designation'] === 'string' ? { designation: s['designation'] } : {}),
    ...(s['demo'] === 1 || s['demo'] === '1' ? { demo: 1 } : {}),
  }),
  component: DonationFlow,
});
