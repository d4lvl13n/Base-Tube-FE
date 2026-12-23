/** The Create page. */
export const create = {
  heading: 'What’s your video about?',
  create: (count: number) => `Create ${count} thumbnail${count === 1 ? '' : 's'}`,
  options: 'Number of thumbnails and ideas',
  number: 'Number of thumbnails',
  ideas: 'Ideas',
  ideaModes: { explore: 'Different ideas', variations: 'Same idea, variations' },
  starting: 'Starting…',
  preparing: 'Preparing your images…',
  priceUnavailable: 'The price is unavailable. Try again.',
  stillHere: 'Your text is still here.',

  auditTitle: 'From your audit',
  auditImage: 'Thumbnail you audited',
  auditUse: 'Use this image',
  auditFull: 'Remove a photo first. You can use up to four.',
  auditFailed: 'This image couldn’t be added. Upload the original file instead.',
  auditMissing: 'The image can’t be shown. Add the original file as a photo.',

  reviewedVideo: 'Start from the video you reviewed',
  storage: 'Your browser can’t keep this text. It will be lost if you leave.',
  styleOffer: 'Use the look you downloaded?',
  styleUse: 'Use it',
  styleKeep: 'Keep mine',

  /** The other way: images of one's own, put together by hand. */
  compose: 'Compose with your own images',

  account: 'Create a free account',
} as const;
