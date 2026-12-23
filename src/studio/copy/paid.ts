/** Buttons that cost credits, and what can stop them. */
export const paid = {
  starting: 'Starting…',
  notEnough: 'Not enough credits',
  getCredits: 'Get credits',
  arrived: 'Your credits arrived.',
  priceIs: (price: string) => `This costs ${price}.`,
  priceChanged: (price: string) => `The price is now ${price}.`,
} as const;
