import { common } from './common';
import { hub } from './hub';

const count = (value: number) => value.toLocaleString('en-US');
const videos = (value: number) => `${count(value)} ${value === 1 ? 'video' : 'videos'}`;
const quoted = (title: string) => `“${title}”`;

/** The list of a channel's videos, and the panel where one is edited. */
export const hubVideos = {
  title: hub.nav.videos,
  add: hub.addVideos,
  untitled: hub.latest.untitled,
  empty: hub.latest.empty,
  noMatch: 'No videos match',
  showAll: 'Show all videos',
  failed: hub.latest.failed,
  moreFailed: 'Couldn’t load more videos.',
  search: 'Search videos',
  filter: 'Filter and order',
  shown: { all: 'All videos', public: 'Public', private: 'Private', processing: 'Processing or failed' },
  orders: { newest: 'Newest first', oldest: 'Oldest first', most_viewed: 'Most viewed', most_liked: 'Most liked' },
  shownThenOrder: (shown: string, order: string) => `${shown}, ${order.toLowerCase()}`,

  list: {
    count: videos,
    public: 'Public',
    publicOf: (title: string) => `Public: ${title}`,
    select: (title: string) => `Select ${title}`,
    selectAll: (value: number) => (value === 1 ? 'Select this video' : `Select these ${videos(value)}`),
    selected: (value: number) => `${count(value)} selected`,
    clear: 'Clear selection',
    actions: 'Actions',
    makePublic: 'Make public',
    makePrivate: 'Make private',
    remove: 'Delete',
    menu: (title: string) => `More for ${title}`,
    views: hub.latest.views,
    likes: (value: number) => `${count(value)} ${value === 1 ? 'like' : 'likes'}`,
    length: (value: string) => `Length ${value}`,
    draft: 'Draft',
    processing: hub.latest.processing,
    failed: hub.latest.failedVideo,
    openDraft: 'Open draft',
    openDraftOf: (title: string) => `Open the draft of ${title}`,
    retry: common.retry,
    retryOf: (title: string) => `Retry processing ${title}`,
    view: 'View video',
    copyLink: 'Copy link',
    retryProcessing: 'Retry processing',
    deleteVideo: 'Delete video',
  },

  processing: {
    checking: 'Checking the file',
    waiting: 'Waiting for its turn',
    making: (quality: string) => `Making the ${quality} version`,
    made: (done: number, total: number) => `${done} of ${total} versions made`,
    failed: 'This video couldn’t be processed. Retry, or add the file again.',
  },

  news: {
    public: (title: string) => `${quoted(title)} is now public`,
    private: (title: string) => `${quoted(title)} is now private`,
    undo: 'Undo',
    ready: (title: string) => `${quoted(title)} is ready`,
    severalReady: (value: number) => `${videos(value)} are ready`,
    restarted: 'Processing started again',
    linkCopied: 'Link copied',
    privateLinkCopied: 'Link copied. Only you can open it until the video is public.',
    copyFailed: 'Your browser blocked the copy. Open the video and copy its address.',
    deleted: (value: number) => (value === 1 ? 'Video deleted' : `${videos(value)} deleted`),
    saved: common.saved,
  },

  errors: {
    visibility: (title: string) => `The visibility of ${quoted(title)} couldn’t be changed.`,
    retry: 'Processing couldn’t be started again. Try again in a minute.',
    save: 'Your changes couldn’t be saved.',
    remove: 'The video couldn’t be deleted.',
    slow: 'Base.Tube didn’t answer in time. Try again.',
    unknown: 'Try again.',
  },

  /** One sentence for a change to several videos. */
  several: {
    done: (value: number, isPublic: boolean) => `${videos(value)} ${value === 1 ? 'is' : 'are'} now ${isPublic ? 'public' : 'private'}.`,
    failed: (value: number) => `${videos(value)} couldn’t be changed and ${value === 1 ? 'is' : 'are'} still selected.`,
    notReady: (value: number) => `${videos(value)} ${value === 1 ? 'isn’t' : 'aren’t'} ready yet.`,
    drafts: (value: number) => `${value === 1 ? '1 is a draft' : `${count(value)} are drafts`}: publish from the draft.`,
  },

  remove: {
    title: (value: number) => (value === 1 ? 'Delete this video?' : `Delete ${videos(value)}?`),
    one: (title: string) => `${quoted(title)} and its views, likes and comments will be gone for good.`,
    many: 'Their views, likes and comments will be gone too. This can’t be undone.',
    action: (value: number) => (value === 1 ? 'Delete video' : `Delete ${videos(value)}`),
    failedSome: (failed: number, total: number) => `${count(failed)} of ${videos(total)} couldn’t be deleted. Try again.`,
  },

  drafts: (value: number) => `${count(value)} ${value === 1 ? 'draft' : 'drafts'}`,

  edit: {
    title: 'Video',
    loadFailed: 'Couldn’t load this video.',
    elsewhere: 'This video isn’t on this channel. It may have been deleted.',
    name: 'Title',
    nameMissing: 'Give the video a title.',
    description: 'Description',
    descriptionPlaceholder: 'What happens in the video',
    descriptionMissing: 'You can change the description but not leave it empty.',
    thumbnail: 'Thumbnail',
    chooseImage: 'Choose another image',
    chosenImage: 'New thumbnail',
    dropImage: 'Keep the current thumbnail',
    wrongImage: 'Choose a JPG, PNG or WebP image.',
    largeImage: 'This image is over 3 MB. Choose a smaller one.',
    imageLost: 'This thumbnail couldn’t be added. Choose it again.',
    play: 'Play video',
    playerFailed: 'The preview couldn’t be loaded.',
    public: 'Public',
    publicInfo: 'A public video is on your channel and in search. A private one is seen only by you.',
    publicLater: 'It can be public once it’s processed.',
    draft: 'This video is a draft. Choose its thumbnail and publish it from there.',
    publishedDraft: 'Change the thumbnail in the draft this video was made from.',
    save: 'Save changes',
    leaveTitle: 'Save your changes?',
    leave: 'You changed this video. Closing now loses what you changed.',
    discard: 'Discard changes',
  },
} as const;
