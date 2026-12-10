import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { MotionConfig } from 'framer-motion';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Footer, Header } from '@/components/platform';
import { Home } from '@/features/home';
import {
  AccountPage,
  AdminPage,
  CampaignDetail,
  CampaignsPage,
  ConstituencyPage,
  DesignSystem,
  EditorialPage,
  FAQPage,
  GovernanceCardsPage,
  LoginPage,
  TransparencyPage,
} from '@/features/pages';
import { Route as ConstituencyRoute } from '@/routes/constituency';

const sendSmsMock = vi.fn(async ({ data }: { data: { phone: string; message: string } }) => ({
  ok: true,
  mode: 'demo' as const,
  recipient: data.phone,
  providerMessage: `Demo mode — simulated SMS to ${data.phone}.`,
}));
const sendOtpMock = vi.fn(async ({ data }: { data: { phone: string } }) => ({
  ok: true,
  mode: 'demo' as const,
  recipient: data.phone,
  providerMessage: `Demo OTP ready for ${data.phone}.`,
}));
const verifyOtpMock = vi.fn(async () => ({
  ok: true,
  verified: true,
  mode: 'demo' as const,
  providerMessage: 'Demo OTP verified.',
}));
const checkBalanceMock = vi.fn(async () => ({
  ok: true,
  mode: 'live' as const,
  balance: 4,
  user: 'Moses Nyarko',
  country: 'Ghana',
  providerMessage: 'Arkesel balance: 4 SMS (Moses Nyarko · Ghana).',
}));
const subscribeContactMock = vi.fn(async ({ data }: { data: { phone: string } }) => ({
  ok: true,
  mode: 'demo' as const,
  recipient: data.phone,
  phoneBook: 'NDC Supporters',
  providerMessage: `Saved ${data.phone} to NDC Supporters.`,
}));

vi.mock('@/lib/sms', () => ({
  sendSmsFn: (opts: { data: { phone: string; message: string; schedule?: string } }) => sendSmsMock(opts),
  sendOtpFn: (opts: { data: { phone: string } }) => sendOtpMock(opts),
  verifyOtpFn: () => verifyOtpMock(),
  checkSmsBalanceFn: () => checkBalanceMock(),
  subscribeContactFn: (opts: { data: { phone: string } }) => subscribeContactMock(opts),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function flush(ms = 30) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function findByText<T extends Element>(container: HTMLElement, selector: string, pattern: RegExp): T {
  const match = Array.from(container.querySelectorAll<T>(selector)).find((el) =>
    pattern.test(el.textContent ?? ''),
  );
  if (!match) {
    throw new Error(
      `Could not find ${selector} matching ${pattern}. Snippet: ${container.textContent?.slice(0, 300)}`,
    );
  }
  return match;
}

async function click(el: HTMLElement, waitMs = 30) {
  await act(async () => {
    el.click();
  });
  await flush(waitMs);
}

async function setInputValue(input: HTMLInputElement | HTMLSelectElement, value: string) {
  await act(async () => {
    const proto =
      input instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await flush();
}

function createTestRouter(initialEntry: string) {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <Header />
        <main>
          <Outlet />
        </main>
        <Footer />
      </>
    ),
  });

  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Home });
  const cardsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/cards',
    component: GovernanceCardsPage,
  });
  const campaignsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/campaigns',
    component: CampaignsPage,
  });
  const campaignDetailRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/campaigns/$id',
    component: () => {
      const { id } = campaignDetailRoute.useParams();
      return <CampaignDetail id={id} />;
    },
  });
  const constituencyRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/constituency',
    validateSearch: ConstituencyRoute.options.validateSearch!,
    component: () => {
      const { region } = constituencyRoute.useSearch();
      return <ConstituencyPage {...(region ? { initial: region } : {})} />;
    },
  });
  const transparencyRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/transparency',
    component: TransparencyPage,
  });
  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/login',
    component: LoginPage,
  });
  const accountRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/account',
    component: AccountPage,
  });
  const adminRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/admin',
    component: AdminPage,
  });
  const faqRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/faq',
    component: FAQPage,
  });
  const aboutRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/about',
    component: () => <EditorialPage slug="about" />,
  });
  const donorRightsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/donor-rights',
    component: () => <EditorialPage slug="donor-rights" />,
  });
  const designSystemRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/design-system',
    component: DesignSystem,
  });
  const donateStubRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/donate',
    component: () => null,
  });
  const privacyStubRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/privacy',
    component: () => <EditorialPage slug="privacy" />,
  });
  const termsStubRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/terms',
    component: () => <EditorialPage slug="terms" />,
  });
  const contactStubRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/contact',
    component: () => <EditorialPage slug="contact" />,
  });

  const routeTree = rootRoute.addChildren([
    indexRoute,
    cardsRoute,
    campaignsRoute,
    campaignDetailRoute,
    constituencyRoute,
    transparencyRoute,
    loginRoute,
    accountRoute,
    adminRoute,
    faqRoute,
    aboutRoute,
    donorRightsRoute,
    designSystemRoute,
    donateStubRoute,
    privacyStubRoute,
    termsStubRoute,
    contactStubRoute,
  ]);

  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
}

describe('Platform features end-to-end', { timeout: 15000 }, () => {
  let container: HTMLDivElement;
  let root: Root;
  const createObjectURLSpy = vi.fn(() => 'blob:demo');
  const revokeObjectURLSpy = vi.fn();

  async function renderAt(initialEntry: string) {
    const queryClient = new QueryClient();
    const router = createTestRouter(initialEntry);
    await router.load();
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <MotionConfig reducedMotion="always">
            <RouterProvider router={router} />
          </MotionConfig>
        </QueryClientProvider>,
      );
    });
    await flush();
    return router;
  }

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    document.documentElement.classList.remove('dark');
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURLSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURLSpy,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
    createObjectURLSpy.mockClear();
    revokeObjectURLSpy.mockClear();
  });

  it('renders Home with local assets, QuickDonate, AllocationChart, FAQ, and Dark mode dialog', async () => {
    await renderAt('/');

    const logoImg = container.querySelector<HTMLImageElement>('img[alt="National Democratic Congress"]');
    expect(logoImg?.getAttribute('src')).toBeTruthy();

    const heroImg = container.querySelector<HTMLImageElement>('.hero-photo');
    expect(heroImg?.getAttribute('src')).toBeTruthy();

    const campaignImgs = Array.from(container.querySelectorAll<HTMLImageElement>('.campaign-image img'));
    expect(campaignImgs.length).toBe(3);
    campaignImgs.forEach((img) => expect(img.getAttribute('src')).toBeTruthy());

    // QuickDonate frequency & amount update Express Pay link
    await click(findByText<HTMLButtonElement>(container, '.quick-donate button', /Monthly/i));
    await click(findByText<HTMLButtonElement>(container, '.quick-donate button', /GHS 200/i));
    const expressLink = findByText<HTMLAnchorElement>(container, '.quick-donate a', /Express pay GHS 200/i);
    expect(expressLink).toHaveAttribute('href', 'https://paystack.shop/pay/i7k9nhia99?amount=200');

    // Interactive allocation legend updates donut readout
    await click(findByText<HTMLButtonElement>(container, '.allocation-legend button', /Civic education/i));
    expect(container.querySelector('.donut')?.textContent).toMatch(/30%.*Civic education/);

    // FAQ accordion expands answer
    await click(findByText<HTMLButtonElement>(container, '.faq-list button', /Can I contribute anonymously\?/i));
    expect(container.textContent).toMatch(/Turn on anonymous giving in the details step/i);

    // Language & Appearance dialog toggles dark mode
    await click(findByText<HTMLButtonElement>(container, 'button', /^EN$/i));
    expect(document.body.textContent).toMatch(/Language & appearance/i);
    await click(findByText<HTMLButtonElement>(document.body, 'button', /Dark appearance/i));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('loads and filters Campaigns and navigates to CampaignDetail with designation link', async () => {
    await renderAt('/campaigns');
    await flush(450);

    expect(container.querySelectorAll('.campaign-card').length).toBe(4);

    // Filter by status Completed -> Volta only
    const statusSelect = container.querySelector<HTMLSelectElement>('select[aria-label="Status"]')!;
    await setInputValue(statusSelect, 'Completed');
    expect(container.querySelectorAll('.campaign-card').length).toBe(1);
    expect(container.textContent).toMatch(/Listening across the Volta\./i);

    // Search mismatch shows empty state & Clear filters restores all 4
    const searchInput = container.querySelector<HTMLInputElement>('input[aria-label="Search campaigns"]')!;
    await setInputValue(searchInput, 'nonexistent-xyz');
    expect(container.textContent).toMatch(/No campaigns match yet\./i);
    await click(findByText<HTMLButtonElement>(container, 'button', /Clear filters/i));
    expect(container.querySelectorAll('.campaign-card').length).toBe(4);

    // Navigate to CampaignDetail for youth campaign
    await renderAt('/campaigns/youth');
    expect(container.textContent).toMatch(/A new generation of possibility\./i);
    const supportLink = findByText<HTMLAnchorElement>(container, 'a', /Support this campaign/i);
    expect(supportLink.getAttribute('href')).toContain('/donate');
    expect(supportLink.getAttribute('href')).toContain('A+new+generation+of+possibility.');
  });

  it('supports region & constituency typeahead selection on /constituency', async () => {
    await renderAt('/constituency?region=Ashanti');

    const regionSelect = container.querySelector<HTMLSelectElement>('select')!;
    expect(regionSelect.value).toBe('Ashanti');

    await click(findByText<HTMLButtonElement>(container, '.typeahead button', /Bantama/i));
    expect(container.textContent).toMatch(/You’re supporting Bantama, Ashanti\./i);
    const giveLink = findByText<HTMLAnchorElement>(container, 'a', /Give to Bantama/i);
    expect(giveLink.getAttribute('href')).toContain('/donate');
    expect(giveLink.getAttribute('href')).toContain('Bantama');
  });

  it('renders Transparency reports and triggers demo report downloads', async () => {
    await renderAt('/transparency');

    expect(container.textContent).toMatch(/Every cedi, accounted for\./i);
    await click(findByText<HTMLButtonElement>(container, 'button', /Q3 2026 transparency report/i));
    expect(createObjectURLSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledTimes(1);
  });

  it('supports Donor Login OTP flow and Account monthly gift pause & cancel controls', async () => {
    await renderAt('/login');

    const contactInput = container.querySelector<HTMLInputElement>('input')!;
    await setInputValue(contactInput, '024 000 0000');
    await click(findByText<HTMLButtonElement>(container, 'button', /Send SMS code/i));
    expect(sendOtpMock).toHaveBeenCalledWith({ data: { phone: '024 000 0000' } });

    expect(container.textContent).toMatch(/Enter your code\./i);
    const otpInput = container.querySelector<HTMLInputElement>('input[data-input-otp]')!;
    await setInputValue(otpInput, '123456');
    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to my giving/i));
    expect(verifyOtpMock).toHaveBeenCalled();

    await renderAt('/account');
    expect(container.textContent).toMatch(/GHS 1,250/);
    expect(container.textContent).toMatch(/NDC-2026-1048/);

    await click(findByText<HTMLButtonElement>(container, 'button', /^Pause$/i));
    expect(container.textContent).toMatch(/GHS 100 each month · Paused/);

    await click(findByText<HTMLButtonElement>(container, 'button', /Cancel gift/i));
    await click(findByText<HTMLButtonElement>(document.body, '[role="alertdialog"] button', /^Cancel gift$/i));
    expect(container.textContent).toMatch(/Your monthly demo gift is cancelled/i);
  });

  it('supports Admin Console RBAC role switching and reconciliation/approval views', async () => {
    await renderAt('/admin');

    expect(container.textContent).toMatch(/GHS 1\.43M/);

    const roleSelect = container.querySelector<HTMLSelectElement>('select[aria-label="Role"]')!;
    await setInputValue(roleSelect, 'Finance Officer');
    expect(container.querySelector('.admin-side')?.textContent).not.toMatch(/Settings/);

    await click(findByText<HTMLButtonElement>(container, '.admin-side button', /^Reconciliation$/i));
    expect(container.textContent).toMatch(/1 mismatch: NDC-2026-1045/i);

    await click(findByText<HTMLButtonElement>(container, '.admin-side button', /^Refunds$/i));
    expect(container.textContent).toMatch(/Refund approval queue/i);

    await setInputValue(roleSelect, 'Campaign Manager');
    await click(findByText<HTMLButtonElement>(container, '.admin-side button', /^SMS Outreach$/i));
    expect(container.textContent).toMatch(/Arkesel SMS Outreach/i);
    await click(findByText<HTMLButtonElement>(container, 'button', /Check Arkesel balance/i));
    expect(checkBalanceMock).toHaveBeenCalled();
    expect(container.textContent).toMatch(/Arkesel balance: 4 SMS/i);
    await click(findByText<HTMLButtonElement>(container, 'button', /Save to Arkesel phonebook/i));
    expect(subscribeContactMock).toHaveBeenCalled();
    await click(findByText<HTMLButtonElement>(container, 'button', /Send SMS via Arkesel/i));
    expect(sendSmsMock).toHaveBeenCalled();
  });

  it('renders Editorial pages and Design System showcase cleanly', async () => {
    await renderAt('/about');
    expect(container.textContent).toMatch(/About this platform/i);

    await renderAt('/donor-rights');
    expect(container.textContent).toMatch(/Donor rights/i);

    await renderAt('/design-system');
    expect(container.textContent).toMatch(/Dignified\. Optimistic\. Clear\./i);
    expect(container.querySelectorAll('.swatch').length).toBe(6);
  });

  it('supports Good Governance Cards live customizer, 8 tiers, and Paystack links on /cards', async () => {
    await renderAt('/cards');

    expect(container.querySelectorAll('.gov-tier-card').length).toBe(8);
    expect(container.textContent).toMatch(/Standard Good Governance Card/i);

    const tierSelect = container.querySelector<HTMLSelectElement>('.gov-customizer select')!;
    await setInputValue(tierSelect, 'gold');
    expect(container.textContent).toMatch(/Gold Good Governance Card/i);

    const nameInput = container.querySelector<HTMLInputElement>('.gov-customizer input')!;
    await setInputValue(nameInput, 'Kwame Boateng');
    expect(container.querySelector('.gov-customizer-preview')?.textContent).toMatch(/Kwame Boateng/i);

    await click(findByText<HTMLButtonElement>(container, '.gov-customizer button', /Monthly/i));
    const paystackLink = findByText<HTMLAnchorElement>(
      container,
      '.gov-customizer a',
      /Express pay GHS 500 via Paystack/i,
    );
    expect(paystackLink).toHaveAttribute(
      'href',
      'https://paystack.shop/pay/i7k9nhia99?amount=500&first_name=Kwame&last_name=Boateng',
    );
  });
});
