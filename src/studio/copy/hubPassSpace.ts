import { common } from './common';

/** What a creator puts inside a pass besides the videos: words, files, a note, answers. */
const count = (value: number) => value.toLocaleString('en-US');
const of = (value: number, max: number) => `${count(value)} of ${count(max)}`;

/** The server's limits are counted in 1,024s: "500 MB", "2 GB". */
const limit = (bytes: number) => (bytes >= 1024 ** 3 ? `${Math.round((bytes / 1024 ** 3) * 10) / 10} GB` : `${Math.round(bytes / 1024 ** 2)} MB`);

/** "24 minutes", "5 hours". */
const wait = (milliseconds: number) => {
  const minutes = Math.max(1, Math.ceil(milliseconds / 60_000));
  const hours = Math.round(minutes / 60);
  return minutes < 60 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
};

export const hubPassSpace = {
  tabs: { label: 'This pass', overview: 'Overview', discussion: 'Discussion' },
  typed: of,

  order: {
    up: 'Move up',
    down: 'Move down',
    /** Read aloud after a move. */
    place: (name: string, place: number, total: number) => `${name}: ${of(place, total)}`,
    stale: 'The list changed in the meantime. This is the current order: move it again.',
    failed: 'The new order wasn’t saved. Try again.',
  },

  description: {
    add: 'Add description',
    edit: (title: string) => `Edit the description of ${title}`,
    label: (title: string) => `Description of ${title}`,
    save: 'Save description',
    failed: 'Couldn’t save the description. Try again.',
  },

  note: {
    title: 'Note to holders',
    info: 'Only the people who hold this pass read it, at the top of their page. They get no email about it.',
    write: 'Write a note',
    edit: 'Edit note',
    save: 'Save note',
    failed: 'Couldn’t load your note.',
    notSaved: 'Couldn’t save the note. Try again.',
  },

  email: {
    leaves: (people: number, milliseconds: number) =>
      `${people === 1 ? '1 holder gets' : `${count(people)} holders get`} one email ${milliseconds > 0 ? `in ${wait(milliseconds)}` : 'any moment now'}`,
    stop: 'Don’t send',
    stopped: 'The email won’t be sent',
    stopFailed: 'Couldn’t stop the email. Try again.',
    failed: 'Couldn’t check if an email to your holders is waiting.',
  },

  files: {
    title: 'Files',
    label: 'Files of this pass',
    info: {
      kinds: (each: number) => `Documents, images, audio, zip and project files, up to ${limit(each)} each.`,
      room: (items: number, total: number) => `Up to ${count(items)} files and links, ${limit(total)} in all.`,
      title: 'Buyers see the title and the description you write, never the name of the file.',
      promise: 'Once somebody has bought the pass, you can replace a file, not remove it.',
    },
    failed: 'Couldn’t load the files of this pass.',
    empty: 'No files yet',
    add: 'Add files',
    addLink: 'Add link',
    drop: 'Drop to add to this pass',
    choose: 'Files to add',
    chooseNew: 'New file',
    actionsFor: (name: string) => `Actions for ${name}`,
    edit: 'Edit',
    editThis: (name: string) => `Edit ${name}`,
    replace: 'Replace file',
    remove: 'Remove from pass',
    /** People, not presses. */
    downloads: (people: number) => (people === 1 ? 'Downloaded by 1 person' : `Downloaded by ${count(people)} people`),
    opens: (people: number) => (people === 1 ? 'Opened by 1 person' : `Opened by ${count(people)} people`),
    space: (bytes: number, max: number) => `${limit(bytes)} of ${limit(max)} used`,
    items: (items: number, max: number) => `${of(items, max)} files and links`,

    upload: {
      waiting: 'Waiting to upload',
      sending: (percent: number) => `Uploading ${percent}%`,
      checking: 'Checking the file',
      replacing: (name: string) => `Replacing it with ${name}`,
      of: (name: string) => `Upload of ${name}`,
      cancel: (name: string) => `Cancel the upload of ${name}`,
      again: 'Try again',
      failed: 'The upload stopped. Try again.',
      /** Left by a tab that was closed. */
      unfinished: 'Upload not finished',
      unfinishedNew: 'The new file wasn’t fully uploaded',
      clear: (name: string) => `Remove the unfinished upload of ${name}`,
      cancelFailed: 'Couldn’t cancel the upload. Try again.',
    },
    refused: {
      kind: (name: string) => `“${name}” wasn’t added. This kind of file can’t be in a pass.`,
      video: (name: string) => `“${name}” wasn’t added. A video goes in the videos of the pass.`,
      empty: (name: string) => `“${name}” wasn’t added. The file is empty.`,
      size: (name: string, max: number) => `“${name}” wasn’t added. A file can be up to ${limit(max)}.`,
      items: (name: string, max: number) => `“${name}” wasn’t added. A pass holds up to ${count(max)} files and links.`,
      room: (name: string, max: number) => `“${name}” wasn’t added. The files of a pass can take ${limit(max)} in all.`,
    },
    form: {
      name: 'Title',
      needsName: 'Give it a title.',
      description: 'Description',
      /** Which file this is, for its creator. */
      file: (name: string, size: string) => `${name}, ${size}`,
      add: (files: number) => (files === 1 ? 'Add file' : `Add ${count(files)} files`),
      link: 'Link',
      badLink: 'Paste a full link that starts with https://',
      video: 'Goes with',
      noVideo: 'The whole pass',
      saveFile: 'Save file',
      saveLink: 'Save link',
      editFile: 'Edit file',
      editLink: 'Edit link',
      failed: 'Couldn’t save it. Try again.',
    },
    removal: {
      title: (name: string) => `Remove “${name}” from this pass?`,
      file: 'Remove file',
      link: 'Remove link',
      done: 'Removed from this pass',
      failed: 'Couldn’t remove it. Try again.',
    },
  },

  discussion: {
    filter: 'Filter the discussion',
    all: 'All',
    unanswered: 'Not answered',
    emails: 'Email me about new messages',
    emailsInfo: 'At most one email an hour for this pass.',
    emailsFailed: 'Couldn’t change this setting. Try again.',
    empty: 'No messages yet',
    allAnswered: 'You answered everyone',
    showAll: 'Show all messages',
    failed: 'Couldn’t load the discussion.',
    moreFailed: `Couldn’t load more messages. ${common.tryAgainLater}`,
  },
} as const;
