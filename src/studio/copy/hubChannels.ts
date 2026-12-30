import { common } from './common';
import { hub } from './hub';

/** The creator's channels: the list, one channel's settings, a new channel. */
export const hubChannels = {
  title: hub.nav.channels,
  create: hub.createChannel,
  all: 'All channels',
  none: hub.noChannel,
  failed: hub.channel.failed,
  view: 'View channel',

  list: {
    channel: 'Channel',
    subscribers: 'Subscribers',
    videos: 'Public videos',
  },

  missing: {
    title: 'This channel isn’t in your account',
    failed: 'Couldn’t load this channel.',
  },

  fields: {
    name: 'Name',
    nameShort: 'Use at least 3 characters.',
    handle: 'Handle',
    handleSuffix: '.base',
    handleInfo: 'The address of your channel. Lowercase letters, numbers and underscores, 3 to 29 characters.',
    handleShort: 'Use at least 3 letters or numbers.',
    handleTaken: 'This handle is taken or reserved.',
    handleChecking: 'Checking the handle',
    handleFree: 'This handle is available',
    handleUnchecked: 'Couldn’t check if this handle is available. It is checked again when you save.',
    handleMoves: (handle: string) => `Links to @${handle} stop working when you save.`,
    banner: 'Banner',
    bannerInfo: 'JPEG, PNG or WebP, up to 3 MB. Best at 1920 × 480 pixels.',
    bannerAdd: 'Add a banner',
    bannerRemove: 'Remove the new banner',
    bannerType: 'Use a JPEG, PNG or WebP image.',
    bannerSize: 'This image is over 3 MB. Use a smaller one.',
    description: 'Description',
    links: 'Links',
    facebook_link: 'Facebook',
    instagram_link: 'Instagram',
    twitter_link: 'X',
    placeholders: {
      facebook_link: 'facebook.com/yourpage',
      instagram_link: 'instagram.com/yourname',
      twitter_link: 'x.com/yourname',
    },
    linkWrong: 'Enter a full link, like facebook.com/yourpage.',
  },

  ideas: {
    suggest: 'Suggest handles',
    label: 'Suggested handles',
    failed: 'Couldn’t suggest handles.',
    none: 'No free handle found for this name.',
  },

  settings: {
    form: 'Channel settings',
    save: 'Save channel',
    saved: 'Channel saved',
    discard: 'Discard changes',
    failed: `The channel wasn’t saved. ${common.tryAgainLater}`,
    left: (name: string) => `Your changes to “${name}” aren’t saved`,
    goBack: 'Go back',
  },

  remove: {
    action: 'Delete channel',
    title: (name: string) => `Delete “${name}”?`,
    body: 'Its videos, subscribers and figures are deleted with it. This can’t be undone.',
    passes: 'Its passes are deleted too. If customers hold one, the channel can’t be deleted.',
    type: (name: string) => `Type “${name}” to confirm`,
    failed: `The channel wasn’t deleted. ${common.tryAgainLater}`,
    done: (name: string) => `“${name}” deleted`,
  },

  youtube: {
    title: 'YouTube connection',
    info: 'Shows that the YouTube channel is yours. Base.Tube can’t post or change anything on it.',
    passes: 'You need it to sell passes.',
    loading: 'Checking the YouTube connection',
    unread: 'Couldn’t check the YouTube connection.',
    off: 'Not connected',
    unnamed: 'Connected',
    connect: 'Connect YouTube',
    disconnect: 'Disconnect',
    /** An account has one connection, on one of its channels. */
    elsewhere: (name: string) => `Connected to “${name}”`,
    onlyFor: (name: string) => `Only “${name}” can be connected`,
    open: 'Open its settings',
    connectTitle: (name: string) => `Connect YouTube to “${name}”?`,
    connectBody: 'The name, description and banner of this channel are replaced with the ones from YouTube. The handle stays the same.',
    didNotOpen: `YouTube didn’t open. ${common.tryAgainLater}`,
    disconnectTitle: 'Disconnect YouTube?',
    disconnectBody: 'The private figures read from YouTube are deleted. The channel keeps its name, description and banner.',
    disconnectPasses: 'Nobody can buy your passes until you connect YouTube again.',
    disconnectFailed: `YouTube is still connected. ${common.tryAgainLater}`,
    disconnected: 'YouTube disconnected',
    disconnectedPending: 'YouTube disconnected. The private figures are still being deleted.',
    connected: 'YouTube connected',
    connectedBody: 'The name, description and banner now come from your YouTube channel.',
    notConnected: 'YouTube wasn’t connected',
    /** Why YouTube sent the creator back without a connection, by the code in the address. */
    refused: {
      state: 'The connection link expired. Nothing was changed. Start the connection again.',
      noChannel: 'That Google account has no YouTube channel. Nothing was changed. Use the Google account that owns your channel.',
      channel_owned: 'This YouTube channel is connected to another Base.Tube account. Disconnect it there first, or connect a different one.',
      cleanupPending: 'The figures of the previous connection are still being deleted. Try again in a few minutes.',
    } as Record<string, string>,
    refusedOther: 'YouTube couldn’t complete the connection. Nothing was changed. Try again.',
  },

  start: {
    youtube: 'Start from your YouTube channel',
    youtubeInfo: 'Copies its name, description and banner. Base.Tube can’t post or change anything on it.',
    more: 'Banner, description and links',
    failed: `The channel wasn’t created. ${common.tryAgainLater}`,
    ready: (name: string) => `“${name}” is ready`,
    addVideos: hub.addVideos,
    createPass: 'Create pass',
    unread: 'Your channel is connected to YouTube, but it couldn’t be loaded.',
  },

  /** What the server refused, by its code. */
  refused: {
    INVALID_HANDLE: 'Use 3 to 29 letters, numbers or underscores.',
    HANDLE_UNAVAILABLE: 'This handle is taken or reserved.',
    INVALID_CHANNEL_NAME: 'Use at least 3 characters.',
    CHANNEL_IMAGE_UPLOAD_FAILED: 'The banner couldn’t be uploaded. Try again.',
    CHANNEL_LIMIT_EXCEEDED: 'You’ve reached today’s limit for new channels. You can create another one tomorrow.',
    UNAUTHORIZED: 'You’re signed out. Sign in, then try again.',
  } as Record<string, string>,
} as const;
