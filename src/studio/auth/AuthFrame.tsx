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

const LINKS = [
  { to: PRICING_PATH, label: auth.pricing },
  { to: '/terms', label: auth.terms },
  { to: '/privacy', label: auth.privacy },
  { to: '/refund', label: auth.refunds },
];

export interface AuthFrameProps {
  title: string;
  /** What comes with the account, or what comes right after it. */
  note?: React.ReactNode;
  /** Its line arrives after the page: keep its place so the form does not move. */
  noteLines?: 0 | 1 | 2;
  /** The other page, for a person who took the wrong one. */
  other: { question: string; link: string; to: string };
  children: React.ReactNode;
}

/** Signing in or creating an account, alone on the page: the brand, a title, the form. */
export function AuthFrame({ title, note, noteLines = 0, other, children }: AuthFrameProps) {
  usePageTitle(title);
  useKeyboardCare();
  return (
    <div className="studio flex min-h-dvh flex-col bg-st-shell px-5">
      <main className="mx-auto w-full max-w-[22.5rem] flex-1 pb-16 pt-14 sm:pt-[14vh]">
        <a href={AI_THUMBNAILS_LANDING_URL} className="-m-1 inline-flex items-center gap-2 rounded-md p-1 text-title font-semibold tracking-tight">
          <img src="/assets/basetubelogo.png" alt="" width={26} height={26} className="size-[1.625rem]" />
          <span>{auth.brand} <span className="font-normal text-st-fg-2">{auth.product}</span></span>
        </a>
        <h1 className="mt-8 text-display font-semibold text-st-fg">{title}</h1>
        <div className={cn('mt-2 text-ui text-st-fg-2', noteLines === 1 && 'min-h-5', noteLines === 2 && 'min-h-10')}>{note}</div>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-ui-sm text-st-fg-2">
          {other.question} <Link to={other.to} className="rounded font-medium text-st-fg underline underline-offset-2 coarse:inline-block coarse:py-3">{other.link}</Link>
        </p>
      </main>
      <nav aria-label={auth.links} className="flex flex-wrap justify-center gap-x-5 gap-y-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ui-xs text-st-fg-3">
        {LINKS.map(({ to, label }) => <Link key={to} to={to} className="rounded transition-colors duration-150 hover:text-st-fg coarse:py-2.5">{label}</Link>)}
      </nav>
    </div>
  );
}
