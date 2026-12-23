/** Advice for the page a person is on. Only what helps them do better work; never what the page already shows. */
export interface HelpTopic {
  title: string;
  tips: readonly string[];
}

export const helpTopics: Record<string, HelpTopic> = {
  '/ai-thumbnails/generate': {
    title: 'Tips for a better thumbnail',
    tips: [
      'Say the most interesting thing viewers will discover in one sentence. The thumbnails are built on it.',
      'Keep the words on the thumbnail to four or five so they read on a phone.',
      'Set your face, logo and colors once in Settings, under Channel style.',
      'Look at a thumbnail at YouTube size before you keep it.',
      'Upload your best three to YouTube’s Test & Compare.',
    ],
  },
  '/ai-thumbnails/projects': {
    title: 'Tips for your library',
    tips: [
      'Open a project to change the words, ask for an edit or compare versions.',
      'Hiding a project deletes nothing. Turn on hidden projects to bring it back.',
      'Compose builds a thumbnail from your own pictures. It is free.',
    ],
  },
  '/ai-thumbnails/audit': {
    title: 'Tips for a useful audit',
    tips: [
      'Give the real video title. The audit checks the image against it.',
      'Fix mobile readability first. Most viewers see thumbnails small.',
      'The audit judges the image. Your real click rate is in YouTube Studio.',
    ],
  },
  '/ai-thumbnails/history': {
    title: 'Tips for past audits',
    tips: [
      'Open a past audit to see what it asked you to change.',
      'Audit the new version of a thumbnail to compare the two scores.',
    ],
  },
};

export const shortcuts: ReadonlyArray<{ keys: string; does: string }> = [
  { keys: 'mod K', does: 'Search' },
  { keys: 'mod B', does: 'Show or hide the menu' },
  { keys: 'mod Enter', does: 'Create' },
  { keys: '← →', does: 'Previous or next version' },
  { keys: 'B', does: 'Hold to see the version before' },
  { keys: 'C', does: 'Compare versions' },
  { keys: 'Y', does: 'See it on YouTube' },
  { keys: '?', does: 'Tips and shortcuts' },
];
