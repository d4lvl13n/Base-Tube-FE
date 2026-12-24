/** The path from an idea to a tested thumbnail, one sentence at the moment it helps. Each is shown once. */
export const tips = {
  close: 'Close tip',
  replay: 'Show the tips again as I work',
  replayed: 'The tips will show again as you work',
  steps: {
    ideas: 'Write your title and see the ideas first. You only pay for the ones you pick.',
    pick: 'Each ticked idea becomes a thumbnail. Press a card to tick it or not. You only pay when you create.',
    compare: 'Compare them side by side. The two that differ most make the best test.',
    byHand: 'Put your logo or text on top. You get a new version, and this one stays as it is.',
    test: 'Download a second one too. YouTube’s Test & Compare shows both and keeps the one people watch most.',
  },
} as const;

export type TipId = keyof typeof tips.steps;
