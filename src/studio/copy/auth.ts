import type { EmailGateReason } from '../../utils/studioFunnel';

const count = (value: number) => value.toLocaleString('en-US');

/** Signing in, creating an account, and the window that asks for one. */
export const auth = {
  brand: 'Base.Tube',
  product: 'Studio',
  signIn: 'Sign in',
  createAccount: 'Create your account',
  or: 'or',
  /** The sign-up with an email, and the code that proves it. */
  signUpForm: {
    google: 'Google',
    discord: 'Discord',
    email: 'Email address',
    password: 'Password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    next: 'Continue',
    checkEmail: 'Check your email',
    codeSentTo: 'Enter the code sent to',
    code: 'Verification code',
    verify: 'Verify email',
    resend: 'Resend code',
    resendIn: (seconds: number) => `Resend in ${seconds}s`,
    resent: 'A new code is on its way. Use the most recent one.',
    changeEmail: 'Change email',
    chooseUsername: 'Choose your username',
    username: 'Username',
    saveUsername: 'Save username',
    incomplete: 'Your account isn’t complete yet. Check your details, or sign in.',
    signInInstead: 'This email address already has an account. Sign in to continue.',
    failed: 'Your account wasn’t created. Try again.',
  },
  /** Under the form: the other page, for a person who took the wrong one. */
  toSignUp: { question: 'New to the Studio?', link: 'Create an account' },
  toSignIn: { question: 'Already have an account?', link: 'Sign in' },
  wallet: 'Sign in with a wallet',
  walletWindow: 'Choose a wallet',
  walletInstead: 'Continue with a wallet',
  walletNoCredits: 'A wallet account does not get the free welcome credits.',
  /** Said only while the server offers the credits. */
  gift: (credits: number, days?: number) =>
    `${count(credits)} free credits once your email is verified.${days ? ` Use them within ${days} days, no card needed.` : ''}`,
  givenOut: 'Today’s welcome credits are all given. Create your account now and get them tomorrow.',
  /** A plan was chosen before: Stripe opens right after the account. */
  nextCheckout: (plan: string, price: string) => `Next: secure checkout for ${plan} (${price}).`,
  ideaSaved: 'Your idea is saved',
  idea: (title: string) => `“${title}”`,
  links: 'Account information',
  pricing: 'Pricing',
  terms: 'Terms',
  privacy: 'Privacy',
  refunds: 'Refunds',

  arriving: {
    signingIn: 'Signing you in…',
    openingCheckout: 'Opening secure checkout…',
  },

  /** The window that asks for an account in the middle of a task. */
  reminder: {
    label: 'Welcome credits',
    title: 'Your welcome credits were not added yet.',
    claim: (credits: number) => `Add my ${credits} free credits`,
    dismiss: 'Not now',
  },
  gate: {
    titles: {
      generate: 'Create your free account',
      edit: 'Create a free account to edit',
      audit: 'Create a free account to audit',
      save: 'Create a free account to save',
      audit_capacity: 'Free audits are used up for today',
      account: 'Create your free account',
    } satisfies Record<EmailGateReason, string>,
    giftBefore: 'New accounts get ',
    giftAfter: ' once the email is verified.',
    giftTerms: (days: number) => `Use them within ${days} days, no card needed.`,
    consent: 'Send me occasional product tips and updates. Optional — you can unsubscribe any time.',
    create: 'Create my free account',
    haveAccount: 'I already have an account',
    signUpTitle: 'Create your free account',
    signInTitle: 'Sign in to your account',
    social: 'Continue with Google or Discord',
    settingUp: 'Setting up your account…',
    addingCredits: 'Adding your credits…',
    creditsAdded: (credits: number) => `${count(credits)} credits added`,
    welcomeAdded: 'Welcome credits added',
    signedIn: 'You’re signed in',
    balance: (credits: number) => `You now have ${count(credits)} credits.`,
    inAccount: 'They are in your account.',
    ready: 'Your account is ready.',
    readyWithout: 'Your account is ready. The welcome credits were not added.',
    goOn: 'Continue',
    tryAgain: 'Try again',
    later: 'You can finish this later from the Studio.',
    /** Why the welcome credits were not added. */
    refused: {
      emailInUse: 'This email is already linked to another base.tube account, so its welcome credits were already used.',
      disposable: 'Welcome credits need a permanent email address.',
      network: 'Welcome credits are limited per network. You can still buy credits.',
      wallet: 'Welcome credits are not available for wallet accounts. They need an account with a verified email address.',
      cannotCheck: 'We could not check your email address just now. Try again in a moment.',
      notVerified: 'Your email address is not verified yet. Verify it with the code or link we sent you, then select Try again.',
      banned: 'Welcome credits are not available for this account.',
      other: 'We could not add your credits yet. Try again in a moment.',
    },
  },
};
