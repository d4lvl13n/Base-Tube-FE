const number = (text: string): number => {
  const value = Number(text);
  return Number.isFinite(value) ? value : 0;
};

/** What a whole number may hold while it is typed: "5,000" becomes 5000, never 5. */
export const wholeText = (text: string): string => text.replace(/\D/g, '');
export const readWhole = (text: string): number => number(wholeText(text));

/** What an amount may hold while it is typed: digits, a dot or a comma. */
export const amountText = (text: string): string => text.replace(/[^\d.,]/g, '');
/** "12.50" and "12,50" are the same amount. A comma before three digits separates thousands. */
export const readAmount = (text: string): number => number(text.replace(/,(?=\d{3}(?:\D|$))/g, '').replace(',', '.'));
