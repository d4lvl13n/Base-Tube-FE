/** Work that runs on the server: what it is called, how it went, and why it failed. */
export const work = {
  /** Read aloud when work changes: "2 thumbnails: Ready." */
  announce: (name: string, state: string) => `${name}: ${state}.`,
  started: (name: string) => `${name}: started.`,
  thumbnails: (count: number) => `${count} thumbnail${count === 1 ? '' : 's'}`,
  names: {
    generate: 'Thumbnail',
    edit: 'Edit',
    overlay: 'Text change',
    audit: 'Audit',
    prepare_brief: 'Suggested details',
    suggest_titles: 'Suggested titles',
    suggest_ideas: 'Ideas',
    describe_style: 'Suggested style',
  } as Record<string, string>,
  yours: 'Your request',
  states: {
    queued: 'Waiting',
    running: 'In progress',
    succeeded: 'Ready',
    partial: 'Some results are ready',
    failed: 'Failed',
  } as Record<string, string>,

  failures: {
    PROVIDER_NOT_REACHED: 'The image service couldn’t be reached. Try again.',
    GENERATION_DECLINED: 'The safety check refused this request. Change the idea or the images.',
    PROVIDER_INVALID_IMAGE: 'One of your images couldn’t be read. Replace it with a JPEG, PNG or WebP file.',
    PROVIDER_INVALID_PARAMETER: 'Something is wrong on our side. Your project is saved. Try again later.',
    PROVIDER_RATE_LIMIT: 'The image service is busy. Try again in a minute.',
    PROVIDER_QUOTA: 'Images can’t be created right now. Your project is saved. Try again later.',
    PROVIDER_ACCESS_DENIED: 'Images can’t be created right now. Your project is saved. Try again later.',
    SOURCE_PREPARATION_FAILED: 'The AI gave no usable answer. Your project is unchanged. Try again.',
    UNSUPPORTED_CLAIM: 'The AI wrote facts that aren’t in your details. Your project is unchanged. Try again.',
    AUDIT_FAILED: 'The AI couldn’t finish this audit. Try again.',
    PROVIDER_REJECTED: 'The image service couldn’t use this request. If it happens again, write to hello@base.tube.',
  } as Record<string, string>,
  failed: 'Something went wrong while creating this.',
  notCharged: 'No credits were charged.',

  /** What suggested details were written from. */
  sources: {
    title: 'video title',
    description: 'public description',
    public_video_title: 'public video title',
    independent_visual_observations: 'image',
    script: 'script',
    image: 'image',
    thumbnail: 'video’s thumbnail',
  } as Record<string, string>,
} as const;
