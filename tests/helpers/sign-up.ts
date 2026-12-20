import { useSignUp } from '@clerk/nextjs';
import { vi } from 'vitest';
import { emptyErrors, fakeSignUp, ok } from './clerk';

export const DETAILS = { email: 'fan@example.com', password: 'correct-horse' };

/**
 * Points the mocked `useSignUp()` at a fresh fake sign-up. The test file
 * must mock `@clerk/nextjs` with `useSignUp: vi.fn()` itself, since vi.mock
 * only hoists within the file that calls it. Tests change the returned
 * object's fields to set up each case; the hook reads them on every render.
 */
export function stubSignUp() {
  const session = {
    signUp: fakeSignUp(),
    errors: emptyErrors(),
    fetchStatus: 'idle' as 'idle' | 'fetching',
  };
  // A fresh object per call, as Clerk returns, so nothing keyed on its
  // identity sees a stale value.
  vi.mocked(useSignUp).mockImplementation(() => ({ ...session }) as never);
  // Verifying the code completes the sign-up, as Clerk does.
  session.signUp.verifications.verifyEmailCode.mockImplementation(() => {
    session.signUp.status = 'complete';
    return ok();
  });
  return session;
}
