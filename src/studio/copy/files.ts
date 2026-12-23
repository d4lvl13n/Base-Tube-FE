/** Choosing and uploading a file. */
export const files = {
  addImage: 'Add an image',
  addScript: 'Add a script (TXT, SRT or VTT)',
  savedFile: 'Saved file',
  uploading: 'Uploading…',
  remove: (thing: string) => `Remove ${thing.toLowerCase()}`,
  imageTooLarge: 'Choose an image under 10 MB.',
  scriptOverSize: 'This script is over 1 MB. Paste an excerpt instead.',
  scriptOverLength: 'This script is over 100,000 characters. Paste an excerpt instead.',
} as const;
