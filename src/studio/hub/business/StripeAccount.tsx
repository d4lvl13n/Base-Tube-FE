import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { useStartStripeConnect, useStripeConnectStatus } from '../../../hooks/usePass';
import { queryKeys } from '../../../utils/queryKeys';
import { hubBusiness } from '../../copy/hubBusiness';
import { Button, Field, InfoTip, Notice, Select } from '../../ui';
import { hubError } from '../hubError';
import { LOCALE } from './businessFormat';

const words = hubBusiness.stripe;

/** Countries Stripe supports for this kind of account (the server has the same list). */
const COUNTRIES = [
  'AE', 'AT', 'AU', 'BE', 'BG', 'CA', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB',
  'GI', 'GR', 'HK', 'HR', 'HU', 'IE', 'IT', 'JP', 'LI', 'LT', 'LU', 'LV', 'MT', 'MX', 'NL', 'NO',
  'NZ', 'PL', 'PT', 'RO', 'SE', 'SG', 'SI', 'SK', 'TH', 'US',
];

/** The browser's region when Stripe supports it; otherwise the creator picks. */
function guessCountry(): string {
  const region = (navigator.language || '').split('-')[1]?.toUpperCase();
  return region && COUNTRIES.includes(region) ? region : '';
}

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames([LOCALE], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Back from Stripe (`?stripe=return|refresh`): read the account again, and what depends on it. */
function useStripeReturn(refetch: () => Promise<unknown>) {
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  const handled = useRef<string | null>(null);
  const returned = params.get('stripe');
  useEffect(() => {
    if (!returned || handled.current === returned) return;
    handled.current = returned;
    void refetch().then(() => client.invalidateQueries({ queryKey: queryKeys.creatorBusiness.all }));
    // Gone from the address, so that a reload does not start over.
    const next = new URLSearchParams(params);
    next.delete('stripe');
    setParams(next, { replace: true });
  }, [returned, refetch, client, params, setParams]);
}

interface StripeAccountProps {
  /** Which of the creator's channels. Their first one by default. */
  channelId?: number;
  /** The page Stripe sends the creator back to. The passes by default. */
  returnTo?: 'passes' | 'business' | 'payouts';
  /** The page already says what the account is for: only its country is added. */
  explained?: boolean;
  /** What the page knows of the account, drawn while Stripe's own answer is missing. */
  unknown?: React.ReactNode;
}

function Why({ exists, picking, country, explained }: { exists: boolean; picking: boolean; country: string | null; explained: boolean }) {
  const text = explained
    ? country && words.inCountry(country)
    : !exists ? words.needed : country ? words.unfinishedIn(country) : words.unfinished;
  if (!text && !picking) return null;
  return (
    <div className="flex min-w-0 items-center gap-1.5 text-ui-sm text-st-fg-2">
      {text && <p>{text}</p>}
      {picking && <InfoTip label={words.country}>{exists || explained ? words.countryInfo : words.neededInfo}</InfoTip>}
    </div>
  );
}

/**
 * The Stripe account that card sales pay into. Nothing is drawn once it is ready, or while its
 * state is not known: it must never stand in the way of the page.
 *
 * The country is asked before Stripe opens. Stripe fixes it when the account is made and builds
 * its form around it, so a guess would leave the creator in front of a form they cannot finish.
 * Until the account accepts payments, "Change country" drops it and starts again.
 */
export function StripeAccount({ channelId, returnTo, explained = false, unknown = null }: StripeAccountProps) {
  const { data: status, isError, refetch } = useStripeConnectStatus(channelId);
  const start = useStartStripeConnect();
  const [country, setCountry] = useState(guessCountry);
  const [changing, setChanging] = useState(false);
  useStripeReturn(refetch);
  const options = useMemo(() => COUNTRIES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name)), []);

  if (isError || !status) return <>{unknown}</>;
  if (status.ready) return null;
  const exists = Boolean(status.accountId);
  const picking = !exists || changing;
  const open = () => start.mutate(picking ? { country, restart: exists, channelId, returnTo } : { channelId, returnTo });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <Why exists={exists} picking={picking} country={status.country ? countryName(status.country) : null} explained={explained} />
        <div className="flex flex-wrap items-center gap-2">
          {picking && (
            <Field label={words.country} hideLabel className="w-48">
              <Select value={country} onChange={(event) => setCountry(event.target.value)}>
                {!country && <option value="" disabled>{words.chooseCountry}</option>}
                {options.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
              </Select>
            </Field>
          )}
          <Button loading={start.isPending} disabled={picking && !country} onClick={open}>
            {changing ? words.startOver : exists ? words.finish : words.connect}
          </Button>
          {exists && (
            <Button variant="ghost" disabled={start.isPending} onClick={() => setChanging(!changing)}>
              {changing ? words.keepCountry : words.changeCountry}
            </Button>
          )}
        </div>
      </div>
      {start.isError && <Notice tone="danger">{hubError(start.error, words.failed)}</Notice>}
    </div>
  );
}
