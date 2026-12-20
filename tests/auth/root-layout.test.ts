import { ClerkProvider } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import RootLayout from '@/app/layout';

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}));
vi.mock('@/app/fonts', () => ({
  fraunces: { variable: '' },
  dmMono: { variable: '' },
  dmSans: { variable: '' },
}));
vi.mock('@clerk/nextjs', () => ({
  ClerkProvider: vi.fn(),
  useAuth: vi.fn(),
}));
vi.mock('@clerk/nextjs/server', () => ({ auth: vi.fn() }));
vi.mock('@vercel/analytics/react', () => ({ Analytics: vi.fn() }));

type Element = ReactElement<{ children?: ReactNode; dynamic?: boolean }>;

function findByType(node: ReactNode, type: unknown): Element | undefined {
  if (node == null || typeof node !== 'object') return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findByType(child, type);
      if (found) return found;
    }
    return undefined;
  }
  const element = node as Element;
  if (element.type === type) return element;
  return findByType(element.props?.children, type);
}

// The root layout wraps every page, the 404 page included. A request for a
// missing file such as /old-chunk.js is skipped by the proxy's matcher, so
// Clerk's middleware never runs for it, and any server-side Clerk call made
// while rendering that 404 throws instead of showing the page. In production
// that turned visitors' 404s into errors. The layout must not ask Clerk who
// is signed in; the components that care ask in the browser.
describe('RootLayout', () => {
  it('renders without asking Clerk for the session on the server', async () => {
    await RootLayout({ children: null });
    expect(auth).not.toHaveBeenCalled();
  });

  // `dynamic` makes ClerkProvider read the session on the server while it
  // renders, which fails on those same 404s.
  it('does not make ClerkProvider read the session on the server', async () => {
    const tree = await RootLayout({ children: null });
    const provider = findByType(tree, ClerkProvider);
    expect(provider).toBeDefined();
    expect(provider?.props.dynamic).toBeUndefined();
  });
});
