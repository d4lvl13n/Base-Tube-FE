/** What the Studio says when the server refuses, fails or does not answer: what happened, then what to do. */
const unit = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const errors = {
  forbidden: 'This account cannot do this. Your saved work is unchanged.',
  conflict: 'This changed in the meantime. Reload the page, then try again.',
  unprocessable: 'The Studio cannot process this request. Your saved work is unchanged.',
  signedOut: 'Your session has ended. Sign in again, then try again.',
  notFound: 'This could not be found. It may have been removed.',
  tooLarge: 'This file is too large. Choose a smaller one.',
  server: 'The Studio could not answer just now. Your saved work is safe. Try again in a moment.',
  network: 'We could not reach base.tube. Check your connection, then try again.',
  timeout: 'This is taking too long to answer. Try again in a moment.',
  tooMany: (seconds: number | null) =>
    `Too many requests. Try again in ${!seconds ? 'a moment' : seconds < 60 ? unit(seconds, 'second') : unit(Math.ceil(seconds / 60), 'minute')}.`,

  exportFailed: 'This image could not be prepared.',
  downloadFailed: 'Could not download this image. Try again.',
  exportChoice: (format: 'png' | 'jpeg', size: 'original' | 'youtube') => `${format === 'jpeg' ? 'JPEG' : 'PNG'}, ${size === 'youtube' ? 'YouTube size' : 'original size'}`,

  startFailed: 'Couldn’t start. Try again.',
  startUnconfirmed: 'We could not confirm the start.',
  startAgainSafely: 'Try again: you will not be charged twice.',
  startRefused: 'This was not started. Your saved work is unchanged.',
  alreadyStarted: 'This has already started. Its progress is shown here.',
  notEnoughCredits: 'You do not have enough credits for this.',
  noStorage: 'Your browser blocks storage, which protects you from being charged twice. Allow it for this site, then try again.',
  paused: 'Starting new work is paused for now. Your work is saved. Try again later.',
  unavailable: 'Starting new work is temporarily unavailable. Your work is saved. Try again in a few minutes.',
  priceIsNow: (credits: number) => `The price is now ${credits} credits.`,
  projectConflict: 'Choose which version of the details to keep first.',
  leftUnsaved: (project: string) => `Your last changes to “${project}” weren’t saved. Open it and type them again.`,

  batch: {
    howMany: 'Choose one to three projects.',
    oneChannel: 'Choose videos from the same YouTube channel. Each project needs its YouTube link.',
    needsTitle: 'Give each project a video title first.',
    perVideo: 'Choose one or two thumbnails per video.',
    limit: 'You can create up to six thumbnails at once.',
  },
} as const;
