import { createFileRoute } from '@tanstack/react-router';
import { FAQPage } from '@/features/pages';
export const Route = createFileRoute('/faq')({ head: () => ({ meta: [{ title: 'FAQ · NDC Donation Platform' }, { name: 'description', content: 'FAQ on the NDC Donation Platform prototype.' }, { property: 'og:title', content: 'FAQ · NDC Donation Platform' }, { property: 'og:description', content: 'FAQ on the NDC Donation Platform prototype.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }), component: FAQPage });
