import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpForm from '@/components/auth/sign-up-form';
import { ok } from '../helpers/clerk';
import { DETAILS, stubSignUp } from '../helpers/sign-up';

const push = vi.fn();

vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@clerk/nextjs', () => ({ useSignUp: vi.fn() }));

let session: ReturnType<typeof stubSignUp>;
let signUp: typeof session.signUp;

beforeEach(() => {
  push.mockReset();
  session = stubSignUp();
  ({ signUp } = session);
});

describe('<SignUpForm />', () => {
  it('walks through details → verify → redirect', async () => {
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText('Email'), DETAILS.email);
    await user.type(screen.getByLabelText('Password'), DETAILS.password);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText(`Enter the code we sent to ${DETAILS.email}.`),
    ).toBeInTheDocument();

    const code = screen.getByLabelText('Verification code');
    expect(code).toHaveFocus();
    await user.type(code, '12-34 56');
    expect(code).toHaveValue('123456');

    await user.click(screen.getByRole('button', { name: 'Verify' }));

    expect(signUp.verifications.verifyEmailCode).toHaveBeenCalledWith({
      code: '123456',
    });
    expect(push).toHaveBeenCalledWith('/');
  });

  it('collects a username on its own step when Clerk asks', async () => {
    signUp.missingFields = ['username'];
    signUp.update.mockImplementation(() => {
      signUp.missingFields = [];
      return ok();
    });
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText('Email'), DETAILS.email);
    await user.type(screen.getByLabelText('Password'), DETAILS.password);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    const username = await screen.findByLabelText('Username');
    expect(username).toHaveFocus();
    await user.type(username, 'fan');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(signUp.update).toHaveBeenCalledWith({ username: 'fan' });
    // Each step is its own form, so the code field mounts fresh rather than
    // React reusing the username input in its place. Reusing it would turn
    // an uncontrolled input controlled, and skip autoFocus, which only runs
    // when an input mounts.
    expect(await screen.findByLabelText('Verification code')).toHaveFocus();
  });

  it('renders extra required fields up front and submits them', async () => {
    const user = userEvent.setup();
    render(
      <SignUpForm
        requiredFields={['username', 'first_name', 'last_name', 'phone_number']}
      />,
    );

    // phone_number isn't collectable here, so it isn't rendered.
    expect(screen.queryByLabelText('Phone Number')).toBeNull();

    await user.type(screen.getByLabelText('Email'), DETAILS.email);
    await user.type(screen.getByLabelText('Username'), 'fan');
    await user.type(screen.getByLabelText('First Name'), 'Ada');
    await user.type(screen.getByLabelText('Last Name'), 'Lovelace');
    await user.type(screen.getByLabelText('Password'), DETAILS.password);
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(signUp.password).toHaveBeenCalledWith({
      emailAddress: DETAILS.email,
      password: DETAILS.password,
      username: 'fan',
      firstName: 'Ada',
      lastName: 'Lovelace',
    });
  });

  it('shows field, captcha and global errors', () => {
    session.errors.fields.emailAddress = { message: 'That email is taken' };
    session.errors.fields.captcha = { message: 'Captcha failed' };
    session.errors.global = [{ code: 'x', message: 'Something went wrong' }];
    render(<SignUpForm />);

    const alerts = screen.getAllByRole('alert').map((a) => a.textContent);
    expect(alerts).toEqual(
      expect.arrayContaining([
        'That email is taken',
        'Captcha failed',
        'Something went wrong',
      ]),
    );
  });

  it('shows a blocking message for uncollectable requirements', async () => {
    signUp.missingFields = ['phone_number'];
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Accounts on this site also require phone number',
    );
  });

  it('disables the form while creating', () => {
    session.fetchStatus = 'fetching';
    render(<SignUpForm />);
    expect(screen.getByRole('button', { name: 'Creating…' })).toBeDisabled();
    expect(screen.getByLabelText('Email')).toBeDisabled();
  });

  it('renders the captcha mount point Clerk needs', () => {
    const { container } = render(<SignUpForm />);
    expect(container.querySelector('#clerk-captcha')).not.toBeNull();
  });
});
