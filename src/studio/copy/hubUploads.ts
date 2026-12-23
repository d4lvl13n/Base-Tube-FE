import type { DraftFieldProblem, LocalPublishBlocker } from '@basetube/api';
import { common } from './common';

/** Adding videos: the drafts, their details, and the list of running uploads. */
const videos = (count: number) => `${count} ${count === 1 ? 'video' : 'videos'}`;
const them = (count: number) => (count === 1 ? 'it' : 'them');

/** Where a file stands. The same words on the page, in the list and in the floating list. */
const file = {
  waiting: 'Waiting to upload',
  uploading: (percent: number) => `Uploading ${percent}%`,
  /** Read aloud once: the number would be repeated at every step. */
  uploadingAloud: 'Uploading',
  uploadOf: (title: string) => `Upload of ${title}`,
  checking: 'Checking the file',
  processing: 'Processing',
  processingInfo: 'Base.Tube has your file and prepares it for viewers. You can fill in the details meanwhile, or close this tab.',
  ready: 'Ready to watch',
  offline: 'Offline',
  offlineDetail: 'The upload continues when you’re back online.',
  retrying: 'Trying again soon',
  /** For a cause we have no words for. */
  retryingDetail: 'Something went wrong on our side. The upload starts again by itself.',
  signIn: 'Sign in again',
  signInDetail: 'Sign in again to continue. Your progress is kept.',
  needsFile: 'Needs its file',
  /** The browser lost the file when the page was reloaded. */
  chooseSame: (name: string, size: string) => `Choose “${name}” (${size}) again. Only the missing parts are uploaded.`,
  chooseRestart: (name: string, size: string) => `Choose “${name}” (${size}). It was started in another browser, so all of it is uploaded again.`,
  chooseUnknown: 'Choose the same file. It was started somewhere else, so all of it is uploaded again.',
  reselect: 'The page was reloaded. Choose the same files again: only the missing parts are uploaded.',
  noFile: 'No file yet',
  noFileDetail: 'Choose the video file for this draft.',
  otherTab: 'Uploading in another tab',
  canceling: 'Canceling…',
  canceled: 'Upload canceled',
  canceledDetail: 'Your details are kept. Choose the file to upload it again.',
  notCanceled: 'Not canceled yet',
  notCanceledDetail: 'Base.Tube couldn’t confirm the cancellation, so the file may still be uploading.',
  notConfirmed: 'Not confirmed yet',
  notConfirmedDetail: 'Base.Tube couldn’t confirm that this upload started. Your details are kept. Come back in a few minutes.',
  notConfirmedRemove: 'Base.Tube couldn’t confirm that this upload started. Remove it, then add the file again.',
  expired: 'Upload expired',
  expiredDetail: 'Your details are kept. Choose the file to upload it again.',
  failed: 'Upload failed',
  processingFailed: 'Processing failed',
  processingFailedDetail: 'Your file and your details are kept.',
  createFailed: 'Draft not created',
  needsHelp: 'Needs our help',
  needsHelpDetail: 'Something went wrong with this video on our side. Your details are kept.',
  support: (code: string) => `Give this reference to support: ${code}`,
  choose: 'Choose file',
  retryNow: 'Try again now',
  retryProcessing: 'Process again',
  checkAgain: 'Check again',
  cancel: 'Cancel upload',
  cancelThis: (title: string) => `Cancel the upload of ${title}`,
} as const;

export const hubUploads = {
  title: 'Add videos',
  file,

  add: {
    drop: 'Drop your videos here',
    release: 'Drop to add your videos',
    choose: 'Choose files',
    limits: 'MP4, MOV or AVI, up to 2 GB each',
    channel: (name: string) => `New videos go to ${name}`,
    changeChannel: 'Change the channel of new videos',
    added: (count: number) => `${videos(count)} added`,
    refused: (count: number) => `${count} ${count === 1 ? 'file wasn’t' : 'files weren’t'} added`,
    /** Files chosen to continue an upload that match none of them. */
    unmatched: (count: number) => `${count === 1 ? 'This file doesn’t' : 'These files don’t'} belong to a video that waits for its file. To add ${them(count)} as new, use “Add videos”.`,
    names: (names: readonly string[]) => (names.length > 4 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : names.join(', ')),
    dismiss: 'Hide this message',
  },

  list: {
    label: 'Your drafts',
    remove: (title: string) => `Delete ${title}`,
    readyToPublish: 'Ready to publish',
    published: 'Published',
    publishing: 'Publishing…',
    notPublished: 'Not published',
    notSaved: 'Not saved',
  },

  progress: {
    uploading: (count: number) => `${videos(count)} uploading. Keep this tab open.`,
    uploadingInfo: 'You can use the rest of Base.Tube meanwhile.',
    paused: (count: number) => `The next uploads are paused.${count > 0 ? ' Keep this tab open.' : ''}`,
    done: 'Everything is saved. You can close this tab.',
    pause: 'Pause the next uploads',
    resume: 'Resume uploads',
  },

  waiting: {
    title: (count: number) => `${videos(count)} ${count === 1 ? 'needs its file' : 'need their files'} again`,
    choose: (count: number) => (count === 1 ? 'Choose the file' : `Choose the ${count} files`),
    continued: (count: number) => `${videos(count)} ${count === 1 ? 'continues' : 'continue'} uploading`,
    remove: (count: number) => (count === 1 ? 'Delete this draft' : `Delete these ${count} drafts`),
    removeTitle: (count: number) => (count === 1 ? 'Delete this draft?' : `Delete these ${count} drafts?`),
    removeDetail: 'Their details and unfinished uploads are deleted. This can’t be undone.',
    removeFailed: (count: number) => `${count === 1 ? 'A draft' : `${count} drafts`} couldn’t be deleted. ${common.tryAgainLater}`,
  },

  notices: {
    signIn: 'Sign in again to continue your uploads. Your progress is kept.',
    signInAction: 'Sign in',
    notKept: 'This browser can’t keep your changes after a reload. Stay on this page until they’re saved.',
    draftGone: 'This draft couldn’t be opened. It may have been deleted, or belong to another account.',
  },

  earlier: {
    title: 'Other uploads',
    dismiss: (name: string) => `Remove ${name} from this list`,
    again: (name: string) => `Upload ${name} again`,
  },

  draft: {
    back: 'All drafts',
    previous: 'Previous draft',
    next: 'Next draft',
    untitled: 'Untitled video',
    title: 'Title',
    description: 'Description',
    descriptionPlaceholder: 'What is this video about?',
    tags: 'Tags',
    tagsPlaceholder: 'Separate tags with commas',
    count: (value: number, max: number) => `${value.toLocaleString('en-US')} of ${max.toLocaleString('en-US')}`,
    thumbnail: 'Thumbnail',
    thumbnailInfo: 'Without a choice, Base.Tube takes an image from the video. Yours can be a JPG or PNG up to 5 MB.',
    thumbnailOf: (title: string) => `Thumbnail of ${title}`,
    thumbnailChoose: 'Choose image',
    thumbnailAutomatic: 'Use an image from the video',
    thumbnailSaving: 'Saving the thumbnail…',
    thumbnailFailed: 'The thumbnail isn’t saved.',
    thumbnailNotKept: 'The thumbnail is lost if you reload the page before it’s saved.',
    play: 'Play the video',
    playing: (title: string) => `${title}, playing`,
    stop: 'Back to the thumbnail',
    unreadable: 'Your browser can’t play this file. You can watch it here once it’s processed.',
  },

  save: {
    failed: 'Not saved.',
    offlineKept: 'Offline. Your changes are kept on this device and saved when you’re back.',
    offlineLost: 'Offline. This browser can’t keep your changes: don’t close this tab.',
    signIn: 'Not saved. Sign in again: your changes are kept.',
    signInLost: 'Not saved. Sign in again before you leave this page.',
    invalid: 'Not saved. Fix the fields in red.',
    conflict: 'Not saved. Choose which version to keep.',
    live: 'Viewers see your changes as soon as they’re saved.',
  },

  conflict: {
    title: 'This draft was changed somewhere else',
    unknown: 'The other version couldn’t be loaded.',
    yours: 'Your version',
    other: 'Saved version',
    empty: 'Empty',
    useSaved: 'Use the saved version',
    keepMine: 'Keep my version',
  },

  publish: {
    action: 'Publish',
    more: 'More actions',
    checking: 'Checking if the video is published…',
    checkAgain: 'Check again',
    done: (title: string) => `“${title}” is published`,
    view: 'View video',
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    /** The browser refused to copy: the link itself is shown instead. */
    linkFailed: 'Your browser blocked the copy. The link:',
    makePrivate: 'Make private',
    privateTitle: 'Make this video private?',
    privateDetail: 'Viewers won’t see it anymore, and it becomes a draft again. Copies already shared can stay visible for a while.',
    privateFailed: `The video couldn’t be made private. ${common.tryAgainLater}`,
    removeFromList: 'Remove from this list',
  },

  remove: {
    draft: 'Delete draft',
    video: 'Delete video',
    title: (title: string) => `Delete “${title}”?`,
    draftDetail: 'Its details and its file are deleted. This can’t be undone.',
    videoDetail: 'Viewers lose access to it, and its file is deleted. This can’t be undone.',
    failed: `It couldn’t be deleted. ${common.tryAgainLater}`,
    done: 'Draft deleted',
    videoDone: 'Video deleted',
  },

  queue: {
    title: 'Uploads',
    uploading: (count: number) => `${count} uploading`,
    processing: (count: number) => `${count} processing`,
    ready: (count: number) => `${count} ready`,
    failed: (count: number) => `${count} failed`,
    clear: 'Clear finished',
    expand: 'Show uploads',
    collapse: 'Hide uploads',
    close: 'Close uploads',
  },
} as const;

const notProcessed = 'You can publish once the video is processed.';

/**
 * Why a draft can’t be published yet: what this device still holds. The missing ones are told
 * where they are fixed: by the state of the save, next to the button, or by the button itself.
 */
export const localBlockers: Partial<Record<LocalPublishBlocker, string>> = {
  NOT_CREATED: notProcessed,
  PLAYBACK_UNAVAILABLE: notProcessed,
  TITLE_INVALID: 'Add a title of up to 255 characters.',
  THUMBNAIL_UNSAVED: 'The thumbnail isn’t saved yet.',
  AUTH_REQUIRED: 'Sign in again to publish.',
};

/** The same, from the server. It can add a reason one day: an unknown one falls back to `unknownBlocker`. */
export const serverBlockers: Partial<Record<string, string>> = {
  VIDEO_NOT_READY: notProcessed,
  PLAYBACK_NOT_READY: notProcessed,
  THUMBNAIL_NOT_READY: 'The thumbnail is being prepared.',
  MODERATION_RESTRICTED: 'This video can’t be published: it goes against our content rules.',
  DRAFT_DELETED: 'This draft was deleted.',
};
export const unknownBlocker = (code: string) => `This video can’t be published yet. ${file.support(code)}`;

/** Why the thumbnail isn’t saved, when we know it. */
export const thumbnailProblems: Partial<Record<string, string>> = {
  THUMBNAIL_FILE_MISSING: 'This browser didn’t keep the image. Choose it again.',
  INVALID_THUMBNAIL: 'This image couldn’t be read. Choose a JPG or PNG.',
  INVALID_DRAFT_ASSET: 'This image couldn’t be read. Choose a JPG or PNG.',
  THUMBNAIL_TOO_LARGE: 'This image is over the 5 MB limit. Choose a smaller one.',
  AUTH_REQUIRED: 'Sign in again, then retry.',
  NETWORK_ERROR: 'The connection was lost. Try again in a moment.',
};
export const unknownThumbnailProblem = 'Something went wrong on our side. Try again in a moment.';

export const fieldProblems: Record<DraftFieldProblem, string> = {
  TITLE_REQUIRED: 'Add a title.',
  TITLE_TOO_LONG: 'Use 255 characters or less.',
  DESCRIPTION_TOO_LONG: 'Use 5,000 characters or less, formatting included.',
  TOO_MANY_TAGS: 'Use 20 tags or less.',
  TAG_TOO_LONG: 'Use 64 characters or less for each tag.',
};
