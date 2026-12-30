import type { ComponentProps } from 'react';
import type { SignIn } from '@clerk/clerk-react';
import { dark } from '@clerk/themes';

export type ClerkAppearance = ComponentProps<typeof SignIn>['appearance'];

const ink = (token: string, opacity?: number) => `rgb(var(--st-${token})${opacity === undefined ? '' : ` / ${opacity}`})`;
const line = 'var(--st-line-strong)';

/** Clerk computes shades from these, so it needs the colour itself, not the name of a token. */
function readToken(token: string): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const channels = getComputedStyle(document.documentElement).getPropertyValue(`--st-${token}`).trim();
  return channels ? `rgb(${channels.split(/\s+/).join(', ')})` : undefined;
}

/** Clerk draws its outlines per variant, so the frame is set at that same level. */
const frame = (state: string, border: string, shadow = 'none') => ({ [`&&[data-variant]${state}`]: { border: `1px solid ${border}`, boxShadow: shadow } });

const control = { height: '2.5rem', maxHeight: 'none', borderRadius: '0.5rem', fontSize: '0.875rem' };
const field = {
  ...control,
  backgroundColor: 'var(--st-fill)',
  color: ink('fg'),
  ...frame('', line),
  ...frame(':hover', ink('fg', 0.28)),
  ...frame(':focus', ink('fg', 0.42), `0 0 0 3px ${ink('fg', 0.1)}`),
  '@media (pointer: coarse)': { height: '2.75rem', fontSize: '1rem' },
};
const button = { ...control, fontWeight: 500, textTransform: 'none', '@media (pointer: coarse)': { height: '2.75rem' } } as const;
const quiet = { ...button, backgroundColor: 'var(--st-fill)', color: ink('fg'), ...frame('', line), '&:hover': { backgroundColor: 'var(--st-fill-active)' } };
const link = { fontWeight: 500, color: ink('fg'), textDecoration: 'underline', textUnderlineOffset: '2px', '&:hover': { color: ink('fg') } };
const filled = {
  ...button,
  '&&[data-variant]': { border: 0, boxShadow: 'none' },
  backgroundColor: ink('fg'),
  backgroundImage: 'none',
  color: ink('shell'),
  '&::before, &::after': { display: 'none' },
  '&:hover, &:focus, &:active': { backgroundColor: ink('fg', 0.92), color: ink('shell') },
};
const label = { fontSize: '0.8125rem', fontWeight: 500, color: ink('fg') };
const hidden = { display: 'none' };
const tab = {
  '&&': { color: ink('fg-2'), backgroundColor: 'transparent' },
  '&&:hover': { color: ink('fg'), backgroundColor: 'var(--st-fill)' },
  '&&.cl-active': { color: ink('fg'), backgroundColor: 'var(--st-fill-active)' },
};

const base = () => ({
  baseTheme: dark,
  variables: {
    colorPrimary: readToken('fg'),
    colorBackground: readToken('shell'),
    colorText: readToken('fg'),
    colorTextSecondary: readToken('fg-2'),
    colorDanger: readToken('danger-fg'),
    colorSuccess: readToken('success-fg'),
    fontFamily: 'var(--st-font)',
    borderRadius: '0.5rem',
  },
});

/**
 * Clerk's sign-in and sign-up in the Studio's look: no card, the form stands on the page (or in
 * the window) it is in. `withSocialButtons: false` hides Clerk's Google and Discord buttons
 * (the account window hands them off to the full page, see EmailGate). `withSwitch: false` hides its
 * link to the other form (the full pages have their own, under the wallet).
 */
export function clerkLook({ withSocialButtons = true, withSwitch = true }: { withSocialButtons?: boolean; withSwitch?: boolean } = {}): ClerkAppearance {
  return {
    ...base(),
    layout: { shimmer: false, logoPlacement: 'none' },
    elements: {
      rootBox: { width: '100%' },
      cardBox: { width: '100%', maxWidth: 'none', borderRadius: 0, border: 0, boxShadow: 'none', overflow: 'visible' },
      card: { width: '100%', maxWidth: 'none', margin: 0, gap: '1.25rem', padding: 0, border: 0, borderRadius: 0, boxShadow: 'none', background: 'none', overflow: 'visible' },
      header: { textAlign: 'left', alignItems: 'flex-start' },
      headerTitle: { fontSize: '1rem', fontWeight: 600, color: ink('fg') },
      headerSubtitle: { fontSize: '0.8125rem', color: ink('fg-2') },
      main: { gap: '1.25rem' },
      socialButtonsBlockButton: quiet,
      socialButtonsIconButton: quiet,
      socialButtonsBlockButtonText: { fontSize: '0.875rem', fontWeight: 500 },
      alternativeMethodsBlockButton: quiet,
      dividerLine: { backgroundColor: 'var(--st-line)' },
      dividerText: { fontSize: '0.75rem', color: ink('fg-3') },
      formFieldLabel: label,
      formFieldInput: field,
      formButtonPrimary: filled,
      identityPreview: { borderRadius: '0.5rem', border: `1px solid ${line}`, boxShadow: 'none', backgroundColor: 'var(--st-fill)' },
      buttonArrowIcon: { display: 'none' },
      footer: { marginTop: '0.75rem', background: 'none' },
      footerAction: { justifyContent: 'center', padding: 0, background: 'none' },
      footerActionText: { fontSize: '0.8125rem', color: ink('fg-2') },
      footerActionLink: { ...link, fontSize: '0.8125rem' },
      footerItem: { border: 0, background: 'none' },
      formResendCodeLink: link,
      identityPreviewEditButton: { color: ink('fg-2') },
      // The username is optional in Clerk (base.tube asks for it later, in its settings; without
      // one the account gets an automatic name). The Studio asks only for the email.
      formFieldRow__username: hidden,
      ...(withSwitch ? {} : { footerAction__signIn: hidden, footerAction__signUp: hidden }),
      ...(withSocialButtons ? {} : { socialButtons: hidden, dividerRow: hidden }),
    },
  };
}

/**
 * Clerk's account page in the Studio's look: its two parts are tabs on top, its sections stand on
 * the page. What Base.Tube keeps itself (the username, the picture, the wallet) is on the profile
 * page: it is hidden here, so each thing has one place. Clerk's own "Delete account" is hidden too:
 * it would remove the sign-in without asking our server, which refuses while customers hold passes.
 */
export function clerkAccountLook(): ClerkAppearance {
  return {
    ...base(),
    variables: { ...base().variables, colorBackground: readToken('surface') },
    elements: {
      rootBox: { width: '100%' },
      cardBox: { '&&': { display: 'block' }, width: '100%', maxWidth: 'none', height: 'auto', borderRadius: 0, border: 0, boxShadow: 'none', overflow: 'visible' },
      // Clerk's own title and its mark in the menu go: the page has a title, and the mark is under the sections.
      // On a phone Clerk swaps the tabs for a menu of its own: `&&` keeps the tabs at every width.
      navbar: {
        '&&': { display: 'block' },
        maxWidth: 'none',
        padding: 0,
        margin: '0 0 1rem',
        border: 0,
        background: 'none',
        '&, & > div': { minHeight: 0, height: 'auto' },
        '& > div:first-of-type, & > div:last-of-type, & > div > div:first-of-type': hidden,
      },
      navbarButtons: { flexDirection: 'row', gap: '0.25rem' },
      navbarButton: { width: 'auto', whiteSpace: 'nowrap', padding: '0.375rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: 500, opacity: 1, ...tab },
      navbarButtonIcon: hidden,
      navbarMobileMenuRow: { '&&': hidden },
      scrollBox: { border: 0, borderRadius: 0, boxShadow: 'none', background: 'none', overflow: 'visible' },
      pageScrollBox: { '&&': { padding: 0 }, overflow: 'visible' },
      page: { gap: 0 },
      header: hidden,
      profileSectionTitleText: { fontSize: '0.875rem', fontWeight: 500, color: ink('fg') },
      profileSection__profile: hidden,
      profileSection__username: hidden,
      profileSection__web3Wallets: hidden,
      profileSection__danger: hidden,
      actionCard: { border: 0, borderRadius: '0.75rem', boxShadow: 'none', backgroundColor: 'var(--st-fill)' },
      badge: { border: 0, boxShadow: 'none', borderRadius: '0.375rem', backgroundColor: 'var(--st-fill-hover)', color: ink('fg-2') },
      formFieldLabel: label,
      formFieldInput: field,
      formButtonPrimary: filled,
      formButtonReset: { ...button, color: ink('fg-2') },
      footer: { display: 'flex', margin: '1.5rem 0 0', padding: 0, background: 'none' },
    },
  };
}
