import { work } from "../studio/copy/work";
import { AI_DAILY_CAPACITY_MESSAGE } from "./plainApiError";

/** What suggested details were written from, in words. */
export const studioSourceLabels = (fields: string[]): string =>
  Array.from(new Set(fields.map((field) => work.sources[field] || field.replace(/_/g, " ")))).join(", ");

export const studioLanguages = [
  ["en", "English"],
  ["fr", "Français"],
  ["es", "Español"],
  ["de", "Deutsch"],
  ["it", "Italiano"],
  ["pt", "Português"],
  ["nl", "Nederlands"],
  ["pl", "Polski"],
  ["ja", "日本語"],
  ["ko", "한국어"],
  ["zh", "中文"],
  ["ar", "العربية"],
  ["hi", "हिन्दी"],
] as const;

/** A short name for started work, used in announcements. */
export function studioOperationName(items: Array<{ action: string }>): string {
  const action = items[0]?.action;
  return action === "generate" ? work.thumbnails(items.length) : work.names[action] || work.yours;
}

/** Why a result failed, from the error code of its item. */
export const studioItemFailureMessage = (errorCode: string | null): string =>
  errorCode === "AI_DAILY_CAPACITY" ? AI_DAILY_CAPACITY_MESSAGE : (errorCode && work.failures[errorCode]) || work.failed;

/** The same, with what it cost when that was nothing. */
export function studioFailureText(item: { errorCode: string | null; quotedCredits: number; actualCredits?: number | null }): string {
  const reason = studioItemFailureMessage(item.errorCode);
  const free = item.quotedCredits > 0 && !item.actualCredits && item.errorCode !== "AI_DAILY_CAPACITY";
  return free ? `${reason} ${work.notCharged}` : reason;
}
