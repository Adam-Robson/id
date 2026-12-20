'use client';

import { useAuth } from '@clerk/nextjs';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import '@/components/styles/sign-in-prompt.css';

/**
 * The pinned sign-in bar for signed-out visitors.
 *
 * It reads the session in the browser rather than taking it from the root
 * layout: the layout also wraps 404s for missing files, which the proxy's
 * matcher skips, and a server-side Clerk call there throws. Until Clerk has
 * loaded the bar stays hidden, so signed-in visitors never see it flash.
 */
export default function SignInPrompt() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded || isSignedIn) return null;

  if (pathname?.startsWith('/sign-in') || pathname?.startsWith('/sign-up')) {
    return null;
  }

  return (
    <div className='sign-in-prompt'>
      <div className='sign-in-prompt-inner'>
        <p className='sign-in-prompt-text'>
          Listen to every song for free, with an account
        </p>
        <div className='sign-in-prompt-links'>
          <Link href='/sign-up' className='sign-in-prompt-cta button'>
            Sign up free
          </Link>
          <Link href='/sign-in'>Sign in</Link>
          <Link href='/privacy'>Privacy</Link>
        </div>
      </div>
    </div>
  );
}
