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

import { DonationFlow } from '@/features/donation';
import { Route as DonateRoute } from '@/routes/donate';

const sendSmsMock = vi.fn(async ({ data }: { data: { phone: string; message: string } }) => ({
  ok: true,
  mode: 'demo' as const,
  recipient: data.phone,
  providerMessage: `Demo mode — simulated SMS to ${data.phone}.`,
}));

const subscribeContactMock = vi.fn(async ({ data }: { data: { phone: string } }) => ({
  ok: true,
  mode: 'demo' as const,
  recipient: data.phone,
  phoneBook: 'NDC Supporters',
  providerMessage: `Saved ${data.phone} to NDC Supporters.`,
}));

vi.mock('@/lib/sms', () => ({
  sendSmsFn: (opts: { data: { phone: string; message: string } }) => sendSmsMock(opts),
  subscribeContactFn: (opts: { data: { phone: string } }) => subscribeContactMock(opts),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25));
  });
}

function findByText<T extends Element>(container: HTMLElement, selector: string, pattern: RegExp): T {
  const match = Array.from(container.querySelectorAll<T>(selector)).find((el) =>
    pattern.test(el.textContent ?? ''),
  );
  if (!match) {
    throw new Error(`Could not find ${selector} matching ${pattern}. Text: ${container.textContent?.slice(0, 300)}`);
  }
  return match;
}

async function click(el: HTMLElement) {
  await act(async () => {
    el.click();
  });
  await flush();
}

function createTestRouter(initialEntry: string) {
  const rootRoute = createRootRoute({ component: Outlet });
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => null,
  });
  const accountRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/account',
    component: () => null,
  });
  const donateRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/donate',
    validateSearch: DonateRoute.options.validateSearch!,
    component: DonationFlow,
  });

  const routeTree = rootRoute.addChildren([indexRoute, accountRoute, donateRoute]);

  return createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [initialEntry] }),
  });
}

describe('Donation payment flow', { timeout: 15000 }, () => {
  const openSpy = vi.fn();
  const writeTextSpy = vi.fn();
  let container: HTMLDivElement;
  let root: Root;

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
  }

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    openSpy.mockReset();
    openSpy.mockReturnValue({} as Window);
    writeTextSpy.mockReset();
    writeTextSpy.mockResolvedValue(undefined);
    vi.stubGlobal('open', openSpy);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextSpy },
    });
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.unstubAllGlobals();
  });

  it('completes the full 3-step Mobile Money + Paystack flow with quick-fill and receipt', async () => {
    await renderAt('/donate');

    await click(findByText<HTMLButtonElement>(container, 'button', /GHS 200/i));
    await click(container.querySelector<HTMLButtonElement>('button[aria-label="Cover processing fee"]')!);
    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to your details/i));

    await click(findByText<HTMLButtonElement>(container, 'button', /Quick-fill sample supporter/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to payment/i));

    expect(container.textContent).toMatch(/Detected network: MTN MoMo/i);

    await click(findByText<HTMLButtonElement>(container, 'button', /Pay GHS 204\.00 with Paystack/i));

    const expectedUrl =
      'https://paystack.shop/pay/i7k9nhia99?amount=204&first_name=Akosua&last_name=Mensah&email=akosua.demo%40example.com';
    expect(openSpy).toHaveBeenCalledWith(expectedUrl, '_blank', 'noopener,noreferrer');

    const fallbackLink = findByText<HTMLAnchorElement>(container, 'a', /Open Paystack checkout/i);
    expect(fallbackLink).toHaveAttribute('href', expectedUrl);

    await click(findByText<HTMLButtonElement>(container, 'button', /I’ve completed payment/i));
    expect(container.textContent).toMatch(/Thank you, Akosua\./i);

    await click(findByText<HTMLButtonElement>(container, 'button', /Send SMS receipt/i));
    expect(sendSmsMock).toHaveBeenCalledWith({
      data: {
        phone: '024 123 4567',
        message: expect.stringContaining('GHS 204'),
      },
    });

    await click(findByText<HTMLButtonElement>(container, 'button', /View receipt summary/i));
    expect(document.body.textContent).toMatch(/Contribution receipt/i);
  });

  it('supports 1-click Express pay directly from Step 1', async () => {
    await renderAt('/donate');

    await click(findByText<HTMLButtonElement>(container, 'button', /Express pay GHS 100 via Paystack/i));

    expect(openSpy).toHaveBeenCalledWith(
      'https://paystack.shop/pay/i7k9nhia99?amount=100',
      '_blank',
      'noopener,noreferrer',
    );
    expect(container.textContent).toMatch(/Complete your payment on Paystack\./i);
  });

  it('handles popup blockers cleanly on Card checkout without rendering local card inputs', async () => {
    openSpy.mockReturnValue(null);
    await renderAt('/donate');

    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to your details/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Quick-fill sample supporter/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to payment/i));

    await click(findByText<HTMLButtonElement>(container, 'button', /^Card$/i));
    expect(container.querySelector('input[placeholder="4242 4242 4242 4242"]')).toBeNull();

    await click(findByText<HTMLButtonElement>(container, 'button', /Pay GHS 100\.00 with Paystack/i));

    const fallbackLink = findByText<HTMLAnchorElement>(container, 'a', /Open Paystack checkout/i);
    expect(fallbackLink).toHaveAttribute(
      'href',
      'https://paystack.shop/pay/i7k9nhia99?amount=100&first_name=Akosua&last_name=Mensah&email=akosua.demo%40example.com',
    );
  });

  it('carries preselected constituency designation and amount from query parameters', async () => {
    await renderAt('/donate?designation=Ablekuma%20Central%20(Greater%20Accra)&amount=50');

    expect(findByText<HTMLElement>(container, 'dd', /Ablekuma Central \(Greater Accra\)/)).toBeInTheDocument();
    expect(findByText<HTMLElement>(container, 'dd', /GHS 50\.00/)).toBeInTheDocument();
  });

  it('shows demo outcome controls when ?demo=1 is active', async () => {
    await renderAt('/donate?demo=1');

    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to your details/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Quick-fill sample supporter/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to payment/i));

    await click(findByText<HTMLButtonElement>(container, 'button', /^failure$/i));
    expect(container.textContent).toMatch(/Let’s try that again\./i);
  });

  it('copies the prefilled Paystack checkout link from Step 3', async () => {
    await renderAt('/donate');

    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to your details/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Quick-fill sample supporter/i));
    await click(findByText<HTMLButtonElement>(container, 'button', /Continue to payment/i));

    await click(findByText<HTMLButtonElement>(container, 'button', /Copy Paystack link/i));
    expect(writeTextSpy).toHaveBeenCalledWith(
      'https://paystack.shop/pay/i7k9nhia99?amount=100&first_name=Akosua&last_name=Mensah&email=akosua.demo%40example.com',
    );
  });

  it('shows a personalized Good Governance Card preview when a card tier is selected', async () => {
    await renderAt('/donate?designation=Good%20Governance%20Card%20%E2%80%94%20Gold&amount=5000');

    expect(container.querySelector('.gov-card-face.gov-tier-gold')).not.toBeNull();
    expect(findByText<HTMLElement>(container, 'dd', /Good Governance Card — Gold/)).toBeInTheDocument();
  });
});
