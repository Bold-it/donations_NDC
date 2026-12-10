import { createFileRoute } from '@tanstack/react-router';
import { GovernanceCardsPage } from '@/features/pages';

export const Route = createFileRoute('/cards')({
  head: () => ({
    meta: [
      { title: 'Good Governance Cards · NDC Donation Platform' },
      {
        name: 'description',
        content:
          'Choose your NDC Good Governance Card tier and participate directly in Ghana’s democratic future.',
      },
      { property: 'og:title', content: 'Good Governance Cards · NDC Donation Platform' },
      {
        property: 'og:description',
        content:
          'Choose your NDC Good Governance Card tier and participate directly in Ghana’s democratic future.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: GovernanceCardsPage,
});
