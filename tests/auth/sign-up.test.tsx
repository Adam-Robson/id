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

const setup = () => renderHook(() => useSignUpFlow({ redirectTo: '/next' }));

// The details and username steps; the code step is in sign-up-verify.test.tsx.
describe('useSignUpFlow', () => {
  it('starts at the details step', () => {
    const { result } = setup();
    expect(result.current.step).toBe('details');
    expect(result.current.blocked).toBe('');
  });

  it('creates the account, sends a code and moves to verify', async () => {
    const { result } = setup();

    await act(() => result.current.submitDetails(DETAILS));

    expect(signUp.password).toHaveBeenCalledWith({
      emailAddress: DETAILS.email,
      password: DETAILS.password,
    });
    expect(signUp.verifications.sendEmailCode).toHaveBeenCalledTimes(1);
    expect(result.current.step).toBe('verify');
    expect(result.current.email).toBe(DETAILS.email);
  });

  it('passes optional fields only when filled in', async () => {
    const { result } = setup();

    await act(() =>
      result.current.submitDetails({
        ...DETAILS,
        username: 'fan',
        firstName: '',
        lastName: 'Doe',
      }),
    );

    expect(signUp.password).toHaveBeenCalledWith({
      emailAddress: DETAILS.email,
      password: DETAILS.password,
      username: 'fan',
      lastName: 'Doe',
    });
  });

  it('stays on details when Clerk rejects them', async () => {
    signUp.password.mockImplementation(() => fail('Email taken'));
    const { result } = setup();

    await act(() => result.current.submitDetails(DETAILS));

    expect(result.current.step).toBe('details');
    expect(signUp.verifications.sendEmailCode).not.toHaveBeenCalled();
  });

  it('asks for a username when Clerk requires one', async () => {
    signUp.missingFields = ['username'];
    const { result } = setup();

    await act(() => result.current.submitDetails(DETAILS));

    expect(result.current.step).toBe('username');
    expect(signUp.verifications.sendEmailCode).not.toHaveBeenCalled();
  });

  it('continues to verify once the username is accepted', async () => {
    signUp.missingFields = ['username'];
    signUp.update.mockImplementation(() => {
      signUp.missingFields = [];
      return ok();
    });
    const { result } = setup();
    await act(() => result.current.submitDetails(DETAILS));

    await act(() => result.current.submitUsername('fan'));

    expect(signUp.update).toHaveBeenCalledWith({ username: 'fan' });
    expect(result.current.step).toBe('verify');
  });

  it('stays on the username step when it is rejected', async () => {
    signUp.missingFields = ['username'];
    signUp.update.mockImplementation(() => fail('Username taken'));
    const { result } = setup();
    await act(() => result.current.submitDetails(DETAILS));

    await act(() => result.current.submitUsername('taken'));

    expect(result.current.step).toBe('username');
  });

  it('blocks on required fields the form cannot collect', async () => {
    signUp.missingFields = ['phone_number', 'legal_accepted'];
    const { result } = setup();

    await act(() => result.current.submitDetails(DETAILS));

    expect(result.current.step).toBe('details');
    expect(result.current.blocked).toBe(
      'Accounts on this site also require phone number, accepting the terms',
    );
  });

  it('stays on details if the code cannot be sent', async () => {
    signUp.verifications.sendEmailCode.mockImplementation(() =>
      fail('Too many codes'),
    );
    const { result } = setup();

    await act(() => result.current.submitDetails(DETAILS));

    expect(result.current.step).toBe('details');
  });

  it('clears a previous block on resubmit', async () => {
    signUp.missingFields = ['phone_number'];
    const { result } = setup();
    await act(() => result.current.submitDetails(DETAILS));
    expect(result.current.blocked).not.toBe('');

    signUp.missingFields = [];
    await act(() => result.current.submitDetails(DETAILS));
    expect(result.current.blocked).toBe('');
    expect(result.current.step).toBe('verify');
  });
});
