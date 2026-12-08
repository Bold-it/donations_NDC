import { createFileRoute } from '@tanstack/react-router';
import { LoginPage } from '@/features/pages';
export const Route = createFileRoute('/login')({ head: () => ({ meta: [{ title: 'Sign in · NDC Donation Platform' }, { name: 'description', content: 'Sign in on the NDC Donation Platform prototype.' }, { property: 'og:title', content: 'Sign in · NDC Donation Platform' }, { property: 'og:description', content: 'Sign in on the NDC Donation Platform prototype.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] }), component: LoginPage });
