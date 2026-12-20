import { useAuth } from '@clerk/nextjs';
import { render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignInPrompt from '@/components/auth/sign-in-prompt';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
vi.mock('@clerk/nextjs', () => ({ useAuth: vi.fn() }));

const session = (value: { isLoaded: boolean; isSignedIn?: boolean }) =>
  vi.mocked(useAuth).mockReturnValue(value as never);

beforeEach(() => {
  vi.mocked(usePathname).mockReturnValue('/albums');
});

// The root layout no longer tells the prompt who is signed in: asking Clerk
// on the server there throws on 404s for missing files, which the proxy
// never sees. So the prompt asks Clerk in the browser and decides alone.
describe('<SignInPrompt />', () => {
  it('invites signed-out visitors to sign up or in', () => {
    session({ isLoaded: true, isSignedIn: false });
    render(<SignInPrompt />);
    expect(screen.getByRole('link', { name: 'Sign up free' })).toHaveAttribute(
      'href',
      '/sign-up',
    );
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    );
  });

  // Members already have an account; the bar would only be in the way.
  it('stays hidden for signed-in visitors', () => {
    session({ isLoaded: true, isSignedIn: true });
    const { container } = render(<SignInPrompt />);
    expect(container).toBeEmptyDOMElement();
  });

  // Before Clerk loads, a signed-in visitor looks the same as a signed-out
  // one. Waiting means a member never sees the bar flash up and vanish.
  it('stays hidden until Clerk knows who is visiting', () => {
    session({ isLoaded: false });
    const { container } = render(<SignInPrompt />);
    expect(container).toBeEmptyDOMElement();
  });

  // The sign-in and sign-up pages are already the answer to the prompt.
  it.each(['/sign-in', '/sign-up', '/sign-in/factor-one'])(
    'stays out of the way on %s',
    (path) => {
      session({ isLoaded: true, isSignedIn: false });
      vi.mocked(usePathname).mockReturnValue(path);
      const { container } = render(<SignInPrompt />);
      expect(container).toBeEmptyDOMElement();
    },
  );
});
