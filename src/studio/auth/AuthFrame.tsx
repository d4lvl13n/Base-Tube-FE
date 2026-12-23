import React from 'react';
import '@fontsource-variable/geist/index.css';
import { Link } from 'react-router-dom';
import { AI_THUMBNAILS_LANDING_URL } from '../../components/pages/ThumbnailLanding/LandingMoved';
import { PRICING_PATH } from '../billing/PlanButton';
import { auth } from '../copy/auth';
import { cn } from '../ui';
import { useKeyboardCare } from '../ui/focusKeeper';
import { usePageTitle } from '../usePageTitle';
import '../ui/studio.css';
import './auth.css';

const STUDIO_LINKS = [
  { to: PRICING_PATH, label: auth.pricing },
  { to: '/terms', label: auth.terms },
  { to: '/privacy', label: auth.privacy },
  { to: '/refund', label: auth.refunds },
];

/** The mark and the name of the product, above the title. */
export const brandClass = '-m-1 inline-flex items-center gap-2 rounded-md p-1 text-title font-semibold tracking-tight';
const studioBrand = (
  <a href={AI_THUMBNAILS_LANDING_URL} className={brandClass}>
    <img src="/assets/basetubelogo.png" alt="" width={26} height={26} className="size-[1.625rem]" />
    <span>{auth.brand} <span className="font-normal text-st-fg-2">{auth.product}</span></span>
  </a>
);

export interface AuthFrameProps {
  title: string;
  /** What comes with the account, or what comes right after it. */
  note?: React.ReactNode;
  /** Its line arrives after the page: keep its place so the form does not move. */
  noteLines?: 0 | 1 | 2;
  /** The other page, for a person who took the wrong one. */
  other?: { question: string; link: string; to: string; state?: unknown };
  children: React.ReactNode;
  /** What the browser tab says after the title, the brand and the links: the Studio's, unless told otherwise. */
  product?: string;
  brand?: React.ReactNode;
  links?: ReadonlyArray<{ to: string; label: string }>;
  /** Beside the form, where the window has room for it. */
  side?: React.ReactNode;
}

/** Signing in or creating an account, alone on the page: the brand, a title, the form. */
export function AuthFrame({ title, note, noteLines = 0, other, children, product, brand = studioBrand, links = STUDIO_LINKS, side }: AuthFrameProps) {
  usePageTitle(title, product);
  useKeyboardCare();
  const page = (
    <div className={cn('flex min-h-dvh flex-col px-5', !side && 'studio bg-st-shell')}>
      <main className="mx-auto w-full max-w-[22.5rem] flex-1 pb-16 pt-14 sm:pt-[14vh]">
        {brand}
        <h1 className="mt-8 text-display font-semibold text-st-fg">{title}</h1>
        <div className={cn('mt-2 text-ui text-st-fg-2', noteLines === 1 && 'min-h-5', noteLines === 2 && 'min-h-10')}>{note}</div>
        <div className="mt-6">{children}</div>
        {other && <p className="mt-6 text-center text-ui-sm text-st-fg-2">
          {other.question} <Link to={other.to} state={other.state} className="rounded font-medium text-st-fg underline underline-offset-2 coarse:inline-block coarse:py-3">{other.link}</Link>
        </p>}
      </main>
      <nav aria-label={auth.links} className="flex flex-wrap justify-center gap-x-5 gap-y-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ui-xs text-st-fg-3">
        {links.map(({ to, label }) => <Link key={to} to={to} className="rounded transition-colors duration-150 hover:text-st-fg coarse:py-2.5">{label}</Link>)}
      </nav>
    </div>
  );
  return side ? <div className="studio min-h-dvh bg-st-shell lg:grid lg:grid-cols-2">{page}{side}</div> : page;
}
