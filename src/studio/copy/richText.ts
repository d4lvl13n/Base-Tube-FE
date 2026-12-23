/** The field for text with formatting: descriptions of videos, channels and passes. */
export const richText = {
  toolbar: (field: string) => `Formatting for ${field.toLowerCase()}`,
  bold: 'Bold',
  italic: 'Italic',
  bullets: 'Bulleted list',
  numbers: 'Numbered list',
  quote: 'Quote',
  link: 'Link',
  linkAddress: 'Link address',
  linkPlaceholder: 'https://',
  linkAdd: 'Add link',
  linkRemove: 'Remove link',
  linkWrong: 'Enter a web address, like example.com.',
} as const;
