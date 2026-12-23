/**
 * The copy contract.
 *
 * Every branch here exists because a creator once saw the alternative: a bare
 * `UPLOAD_INITIALIZATION_UNKNOWN`, a truncated stack trace, or a "Failed" with
 * nothing after it. The assertions are on the exact sentences, so changing a
 * message is a deliberate act rather than a side effect.
 */
import {
  describeUploadError,
  isReadableServerMessage,
  uploadCopy,
  uploadErrorCopyFor,
} from '../uploadCopy';

describe('describeUploadError', () => {
  it.each([
    ['UPLOAD_FILE_TOO_LARGE', 'This file is over the 2 GB limit.'],
    ['PAYLOAD_TOO_LARGE', 'This file is over the 2 GB limit.'],
    ['INVALID_UPLOAD_METADATA', 'We accept MP4, MOV and AVI files.'],
    ['MEDIA_VALIDATION_FAILED', 'We can’t read this video. The file may be damaged. Export it again as MP4, then add it.'],
    ['MEDIA_SIZE_MISMATCH', 'The file changed during the upload. Add it again.'],
    ['PROCESSING_RETRIES_EXHAUSTED', 'We couldn’t process this video. Try again from your videos, or add the file again.'],
    ['UPLOAD_INTAKE_PAUSED', 'Uploads are paused for maintenance. Try again in a few minutes.'],
    ['STORAGE_UNAVAILABLE', 'Our servers are busy. The upload starts again by itself.'],
    ['NETWORK_ERROR', 'The connection was lost. The upload starts again by itself.'],
    ['CHANNEL_FORBIDDEN', 'Choose one of your own channels.'],
    ['UPLOAD_INITIALIZATION_UNKNOWN', 'We couldn’t confirm that this upload started. Remove it, then add the file again.'],
    ['UPLOAD_ADMISSION_BUSY', 'You can upload 8 videos at once. This one starts when another is done.'],
    ['FILE_RESELECT_REQUIRED', 'The page was reloaded. Choose the same file again: only the missing parts are uploaded.'],
  ])('%s reads as a sentence a creator can act on', (code, expected) => {
    expect(describeUploadError(code)).toBe(expected);
    expect(uploadErrorCopyFor(code)).toBe(expected);
  });

  it('has a sentence for a code it does not know, which a screen can replace by its own', () => {
    expect(describeUploadError('WHAT_IS_THIS')).toBe(uploadCopy.unknownFailure);
    expect(describeUploadError(null)).toBe(uploadCopy.unknownFailure);
    expect(describeUploadError('WHAT_IS_THIS', 'Try again in a moment.')).toBe('Try again in a moment.');
    expect(describeUploadError('UPLOAD_FILE_TOO_LARGE', 'Try again in a moment.')).toBe(uploadCopy.fileTooLarge);
  });

  it('never shows the copy of a code that is not in the map', () => {
    expect(uploadErrorCopyFor('WHAT_IS_THIS')).toBeNull();
    expect(uploadErrorCopyFor(null)).toBeNull();
  });

  it('takes nothing a program wrote for a sentence', () => {
    const debris = [
      'UPLOAD_STATE_INVALID',
      'UPLOAD_INTAKE_R2_ENDPOINT is required to use Upload V2 intake storage',
      'declaredSizeBytes exceeds policy',
      '{"error":{"code":"MEDIA_VALIDATION_FAILED"}}',
      'TypeError: cannot read x\n    at upload (upload-transfer.ts:120:5)',
      'Request failed with status code 500',
      `A${'a'.repeat(200)}`,
    ];
    for (const message of debris) {
      expect(isReadableServerMessage(message)).toBe(false);
    }
  });

  it('accepts a server sentence up to 160 characters and rejects the one after it', () => {
    const atLimit = `${'a'.repeat(159)}.`;
    expect(atLimit).toHaveLength(160);
    expect(isReadableServerMessage(atLimit)).toBe(true);
    expect(isReadableServerMessage(`${atLimit}.`)).toBe(false);
  });
});

describe('upload copy style', () => {
  it('is sentence case, without codes, exclamation marks or emoji', () => {
    for (const sentence of Object.values(uploadCopy)) {
      expect(sentence).not.toMatch(/!/);
      // No SCREAMING_SNAKE codes anywhere in the visible words.
      expect(sentence).not.toMatch(/\b[A-Z][A-Z0-9]*(_[A-Z0-9]+)+\b/);
      // Printable ASCII plus the typographic punctuation we allow — anything
      // else (an emoji, a stray control character) fails here.
      expect(sentence).toMatch(/^[\x20-\x7E\u2019\u2026]*$/);
    }
  });

  it('uses the words of a creator, not ours', () => {
    for (const sentence of Object.values(uploadCopy)) {
      expect(sentence).not.toMatch(/\b(slot|in flight|storage|service|session|codec|H\.264|parts? confirm)/i);
    }
  });

  it('fits in a queue row: 120 characters', () => {
    const tooLong = Object.entries(uploadCopy)
      .filter(([, sentence]) => sentence.length > 120)
      .map(([key]) => key);
    expect(tooLong).toEqual([]);
  });
});
