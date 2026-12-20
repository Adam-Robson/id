import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import useSignUpFlow from '@/lib/hooks/use-sign-up-flow';
import { fail, ok } from '../helpers/clerk';
import { DETAILS, stubSignUp } from '../helpers/sign-up';

const push = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@clerk/nextjs', () => ({ useSignUp: vi.fn() }));

let signUp: ReturnType<typeof stubSignUp>['signUp'];

beforeEach(() => {
  push.mockReset();
  ({ signUp } = stubSignUp());
});

/** Renders the flow and gets it to the code step. */
async function atVerify() {
  const hook = renderHook(() => useSignUpFlow({ redirectTo: '/next' }));
  await act(() => hook.result.current.submitDetails(DETAILS));
  return hook;
}

// The code step, after details are accepted and the email code is sent.
describe('useSignUpFlow verification', () => {
  it('verifies the code, finalizes and redirects', async () => {
    const { result } = await atVerify();

    await act(() => result.current.submitCode('123456'));

    expect(signUp.verifications.verifyEmailCode).toHaveBeenCalledWith({
      code: '123456',
    });
    expect(signUp.finalize).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith('/next');
  });

  it('does not finalize on a wrong code', async () => {
    signUp.verifications.verifyEmailCode.mockImplementation(() =>
      fail('Incorrect code'),
    );
    const { result } = await atVerify();

    await act(() => result.current.submitCode('000000'));

    expect(signUp.finalize).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(result.current.step).toBe('verify');
  });

  it('explains what is still missing after verification', async () => {
    signUp.verifications.verifyEmailCode.mockImplementation(() => {
      signUp.missingFields = ['first_name'];
      return ok();
    });
    const { result } = await atVerify();
    signUp.missingFields = ['first_name'];

    await act(() => result.current.submitCode('123456'));

    expect(result.current.blocked).toBe(
      'Your email is verified, but this account still needs first name.',
    );
    expect(signUp.finalize).not.toHaveBeenCalled();
  });

  it('reports an incomplete account with nothing missing', async () => {
    signUp.verifications.verifyEmailCode.mockImplementation(ok);
    const { result } = await atVerify();

    await act(() => result.current.submitCode('123456'));

    expect(result.current.blocked).toBe(
      'Your email is verified, but the account could not be completed.',
    );
    expect(push).not.toHaveBeenCalled();
  });

  it('does not redirect if finalizing fails', async () => {
    signUp.finalize.mockImplementation(() => fail('Session error'));
    const { result } = await atVerify();

    await act(() => result.current.submitCode('123456'));

    expect(push).not.toHaveBeenCalled();
  });
});
