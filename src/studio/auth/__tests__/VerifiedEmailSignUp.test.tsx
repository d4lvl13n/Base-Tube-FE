import React, { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import VerifiedEmailSignUp from '../VerifiedEmailSignUp';

let mockResource: any;
const mockActivate = jest.fn();
jest.mock('@clerk/clerk-react', () => ({
  useUser: () => ({ isSignedIn: false }),
  useSignIn: () => ({ signIn: {} }),
  useSignUp: () => ({ isLoaded: true, signUp: mockResource, setActive: mockActivate }),
  SignUp: () => <div>Clerk continuation</div>,
}));
const base = '/ai-thumbnails/sign-up';
const done = '/ai-thumbnails/auth/continue';
const renderForm = (url = base) => render(
  <StrictMode><MemoryRouter initialEntries={[url]}>
    <VerifiedEmailSignUp routing="path" path={base} signInUrl="/ai-thumbnails/sign-in" forceRedirectUrl={done} />
  </MemoryRouter></StrictMode>,
);
beforeEach(() => {
  jest.clearAllMocks();
  mockResource = {
    status: null, verifications: { emailAddress: { strategy: null } },
    create: jest.fn().mockImplementation(async () => mockResource),
    unverifiedFields: ['email_address'],
    prepareEmailAddressVerification: jest.fn(),
    authenticateWithRedirect: jest.fn(),
    attemptEmailAddressVerification: jest.fn().mockResolvedValue({ status: 'complete', createdSessionId: 'session' }),
  };
});
function submit() {
  fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'testing@example.invalid' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test value' } });
  const button = screen.getByRole('button', { name: 'Continue' });
  fireEvent.click(button);
  fireEvent.click(button);
}
it.each([false, true])('submits once and only requests a code when Clerk did not prepare one (already prepared = %s)', async prepared => {
  renderForm();
  expect(document.querySelectorAll('#clerk-captcha')).toHaveLength(1);
  mockResource.status = 'missing_requirements';
  if (prepared) mockResource.verifications.emailAddress = { strategy: 'email_code', status: 'unverified' };
  submit();
  const code = await screen.findByLabelText('Verification code');
  expect(mockResource.create).toHaveBeenCalledTimes(1);
  expect(mockResource.prepareEmailAddressVerification).toHaveBeenCalledTimes(prepared ? 0 : 1);
  expect(screen.getByRole('button', { name: /Resend in/ })).toBeDisabled();
  fireEvent.change(code, { target: { value: '123456' } });
  fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));
  await waitFor(() => expect(mockActivate).toHaveBeenCalledWith({ session: 'session', redirectUrl: done }));
  expect(mockResource.prepareEmailAddressVerification).toHaveBeenCalledTimes(prepared ? 0 : 1);
});
it('remounting with a pending challenge resumes the same code. Only an explicit resend prepares another', async () => {
  mockResource.status = 'missing_requirements';
  mockResource.emailAddress = 'creator@example.invalid';
  mockResource.verifications.emailAddress = { strategy: 'email_code', status: 'unverified', expireAt: new Date(Date.now() + 100000) };
  renderForm();
  expect(screen.getByLabelText('Verification code')).toBeInTheDocument();
  expect(mockResource.create).not.toHaveBeenCalled();
  expect(mockResource.prepareEmailAddressVerification).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Resend code' })); });
  expect(mockResource.prepareEmailAddressVerification).toHaveBeenCalledTimes(1);
});
describe('when Clerk also requires a username', () => {
  const verified = { status: 'missing_requirements', missingFields: ['username'], unverifiedFields: [] };
  const save = (username: string) => {
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: username } });
    fireEvent.click(screen.getByRole('button', { name: 'Save username' }));
  };

  it('asks for it after the code, then opens the session', async () => {
    mockResource.attemptEmailAddressVerification.mockResolvedValue(verified);
    mockResource.update = jest.fn().mockResolvedValue({ status: 'complete', createdSessionId: 'session' });
    renderForm();
    mockResource.status = 'missing_requirements';
    submit();
    fireEvent.change(await screen.findByLabelText('Verification code'), { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify email' }));
    expect(await screen.findByRole('heading', { name: 'Choose your username' })).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mockActivate).not.toHaveBeenCalled();
    save(' creator_1 ');
    await waitFor(() => expect(mockActivate).toHaveBeenCalledWith({ session: 'session', redirectUrl: done }));
    expect(mockResource.update).toHaveBeenCalledWith({ username: 'creator_1' });
  });

  it('comes back to it after a reload, and says why a username is refused', async () => {
    Object.assign(mockResource, verified, {
      verifications: { emailAddress: { strategy: 'email_code', status: 'verified' } },
      update: jest.fn().mockRejectedValue({ errors: [{ longMessage: 'That username is taken. Please try another.' }] }),
    });
    renderForm();
    save('creator_1');
    expect(await screen.findByRole('alert')).toHaveTextContent('That username is taken. Please try another.');
    expect(screen.getByLabelText('Username')).toBeInvalid();
    expect(mockResource.create).not.toHaveBeenCalled();
    expect(mockActivate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Change email' }));
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
it('keeps the OAuth callback on the Clerk continuation route', () => {
  renderForm(base + '/sso-callback');
  expect(screen.getByText('Clerk continuation')).toBeInTheDocument();
  expect(mockResource.create).not.toHaveBeenCalled();
});
it('keeps social sign-up in the Studio flow', async () => {
  renderForm();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: /google/i })); });
  expect(mockResource.authenticateWithRedirect).toHaveBeenCalledWith({
    strategy: 'oauth_google', redirectUrl: base + '/sso-callback', redirectUrlComplete: done,
  });
  expect(mockResource.create).not.toHaveBeenCalled();
});
