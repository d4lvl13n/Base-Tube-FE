import { useQuery } from "@tanstack/react-query";
import { getWelcomeOffer } from "../api/toolFunnel";
import { offer as text } from "../studio/copy/offer";
import type { SubscriptionTrial } from "../types/subscription";
import type { WelcomeOffer } from "../types/toolFunnel";

export const welcomeOfferKey = ["tool", "welcome-offer"] as const;

/**
 * The welcome gift as the pages show it (GET /tool/welcome-offer, public).
 * The gift can be disabled by config, so it is shown only when the server says a
 * number of credits (> 0). Unknown (loading, failed or malformed) reads as no
 * gift: nothing is promised until the server says so.
 */
export interface WelcomeOfferView {
  /** Credits a new account gets once its email is verified; null: no welcome gift. */
  credits: number | null;
  validDays?: number;
  /** The gift is on but today's are all given: new accounts get them the next day. */
  givenOut: boolean;
}

export function welcomeOfferView(offer: WelcomeOffer | undefined): WelcomeOfferView {
  const credits = offer && Number.isInteger(offer.credits) && offer.credits > 0 ? offer.credits : null;
  const validDays = offer?.validDays;
  return { credits, ...(validDays && Number.isInteger(validDays) && validDays > 0 ? { validDays } : {}), givenOut: credits !== null && offer?.available === false };
}

export function useWelcomeOffer(): WelcomeOfferView {
  const { data } = useQuery({
    queryKey: welcomeOfferKey,
    queryFn: () => getWelcomeOffer(),
    staleTime: 5 * 60_000,
    retry: false,
  });
  return welcomeOfferView(data);
}

export function welcomeTerms(offer: WelcomeOfferView): string {
  if (!offer.validDays || !offer.credits || offer.givenOut) return "";
  return text.terms(offer.validDays, offer.credits === 180);
}

/** "50 free credits". */
export const freeCreditsText = (credits: number) => text.freeCredits(credits);

export const WELCOME_CREDITS_GIVEN_OUT = text.givenOut;

/**
 * The line under the visitor's "Create a free account to generate" button: the
 * welcome credits when the gift is on, else the free trial that follows the
 * sign-up (`trial`: the plan catalog's), else how creating is paid for.
 */
export function visitorWelcomeLine(offer: WelcomeOfferView, trial: SubscriptionTrial | null = null): string {
  if (offer.credits !== null)
    return offer.givenOut
      ? WELCOME_CREDITS_GIVEN_OUT
      : offer.validDays
        ? `${text.newAccounts(offer.credits)} ${welcomeTerms(offer)}`
        : text.newAccountsUse(offer.credits);
  if (trial) return text.freeThenTrial(trial);
  return text.freeThenCredits;
}

/** The account gate's line under its title: the gift when it is on, else the free trial, else how creating is paid for. */
export function gateOfferLine(offer: WelcomeOfferView, trial: SubscriptionTrial | null = null): string | null {
  if (offer.credits !== null) return null; // The gate shows the gift itself (with the amount highlighted).
  if (trial) return text.freeAfterTrial(trial);
  return text.freeThenCredits;
}

/**
 * When deferred welcome credits arrive, as read: "on 29 September" (a date
 * without a time is that calendar day), or "tomorrow" when the server gave no
 * readable day.
 */
export function welcomeGrantWhen(grantOn: string | null | undefined): string {
  if (!grantOn) return text.tomorrow;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(grantOn);
  const time = Date.parse(dateOnly ? `${grantOn}T00:00:00Z` : grantOn);
  if (!Number.isFinite(time)) return text.tomorrow;
  return text.onDay(new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", ...(dateOnly ? { timeZone: "UTC" } : {}) }).format(time));
}

/** The gate after a confirmation that deferred the welcome credits to another day. */
export function deferredWelcomeMessage(credits: number | null, grantOn: string | null | undefined): string {
  return text.deferred(credits, welcomeGrantWhen(grantOn));
}

/** A visitor's audit refused because today's free audits are used up on the platform (429 ANONYMOUS_AUDIT_CAPACITY). */
export function auditCapacityMessage(offer: WelcomeOfferView, trial: SubscriptionTrial | null = null): string {
  if (offer.credits !== null && !offer.givenOut)
    return text.auditsUsedUp.credits(offer.credits);
  if (offer.credits === null && trial)
    return text.auditsUsedUp.trial(trial.days);
  return text.auditsUsedUp.plain;
}
