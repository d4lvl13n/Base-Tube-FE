/** Signing in to Base.Tube, creating an account, and the first minute after. */
export const join = {
  signIn: 'Sign in',
  createAccount: 'Create your account',
  toSignUp: { question: 'New to Base.Tube?', link: 'Create an account' },
  toSignIn: { question: 'Already have an account?', link: 'Sign in' },
  terms: 'Terms',
  privacy: 'Privacy',

  checking: 'Checking your session…',
  already: 'You’re already signed in to Base.Tube',
  /** Someone sent here by a plugin whose request was refused. */
  plugin: 'Connecting a plugin? Go back to ChatGPT or Codex and start the connection again.',
  enter: 'Go to Base.Tube',
  toConsent: 'Continue to Base.Tube consent',

  welcome: {
    title: 'What do you want to do first?',
    watch: 'Watch videos',
    publish: 'Publish a video',
  },
  username: {
    title: 'Choose your username',
    form: 'Your username',
    save: 'Save username',
    failed: 'Your username wasn’t saved. Try again.',
  },
} as const;
