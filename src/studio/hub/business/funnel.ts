import { hubBusiness } from '../../copy/hubBusiness';
import type { Funnel } from '../../../types/creatorBusiness';
import { formatRatio, stepConversion } from './format';

const words = hubBusiness.funnel;

export type FunnelStepKey = 'visits' | 'uniqueVisitors' | 'checkoutsStarted' | 'paid';

export interface FunnelStepView {
  key: FunnelStepKey;
  label: string;
  /** null when visits were not counted. */
  value: number | null;
  /** Bar length, 0–100, proportional to the largest known step (2 at least when not zero). */
  width: number;
}

export interface FunnelView {
  steps: FunnelStepView[];
  /** Between unique visitors and checkouts: "12% started a checkout". */
  toCheckout: string | null;
  /** Between checkouts and paid, the API's own ratio: "50% of them paid". */
  toPaid: string | null;
  /** The whole way in one line, the API's own ratio: "3.2% of visitors paid". */
  headline: string | null;
  /** "3 abandoned (25%)" when a checkout was started. */
  abandoned: string | null;
}

const STEPS: readonly FunnelStepKey[] = ['visits', 'uniqueVisitors', 'checkoutsStarted', 'paid'];

/** Visit → unique visitor → checkout → paid, with bar lengths and the share that passes each step. */
export function funnelView(funnel: Funnel): FunnelView {
  const max = Math.max(0, ...STEPS.map((key) => funnel[key] ?? 0));
  const steps = STEPS.map((key) => {
    const value = funnel[key];
    return { key, label: words[key], value, width: value && max > 0 ? Math.max(2, Math.round((value / max) * 1000) / 10) : 0 };
  });

  const { checkoutsStarted, checkoutConversion, visitConversion, abandoned } = funnel;
  const toCheckout = stepConversion(checkoutsStarted, funnel.uniqueVisitors);
  return {
    steps,
    toCheckout: toCheckout === null ? null : toCheckout > 1 ? words.moreCheckouts : words.startedCheckout(formatRatio(toCheckout)),
    toPaid: checkoutConversion === null ? null : words.ofThemPaid(formatRatio(checkoutConversion)),
    headline: visitConversion === null ? null : visitConversion > 1 ? words.morePaid : words.visitorsPaid(formatRatio(visitConversion)),
    abandoned: checkoutsStarted > 0 ? words.abandoned(abandoned, formatRatio(abandoned / checkoutsStarted)) : null,
  };
}
