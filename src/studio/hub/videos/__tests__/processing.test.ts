import type { ProcessingVideo } from '../../../../hooks/useVideoProcessing';
import { uploadCopy } from '../../../../components/upload/uploadCopy';
import { failureReason, phaseOf, processingStep, verdictOf } from '../processing';

const row = (over: Partial<ProcessingVideo> = {}): ProcessingVideo => ({ videoId: 42, status: 'processing', renditions: [], ...over });
const FAILED = 'This video couldn’t be processed. Retry, or add the file again.';

it('says what is being done, never how much of it', () => {
  expect(processingStep(row())).toBe('Checking the file');
  expect(processingStep(undefined)).toBeNull();
  expect(processingStep(row({ renditions: [{ quality: '480p', state: 'pending' }] }))).toBe('Waiting for its turn');
  expect(processingStep(row({ renditions: [{ quality: '480p', state: 'verified' }, { quality: '720p', state: 'in_progress' }] }))).toBe('Making the 720p version');
  expect(processingStep(row({ renditions: [{ quality: '480p', state: 'verified' }, { quality: '720p', state: 'pending' }] }))).toBe('1 of 2 versions made');
});

it('takes a video kept as it came for ready, though no version was made of it', () => {
  expect(verdictOf(row({ status: 'processed' }))).toBe('processed');
  expect(phaseOf('processed')).toBe('ready');
  expect(verdictOf(row())).toBeNull();
  expect(verdictOf(undefined)).toBeNull();
});

it('gives the reason of a failure when we have words for it, never those of the server', () => {
  expect(failureReason(row({ status: 'failed', error: { message: 'Unsupported codec' } }))).toBe(FAILED);
  expect(failureReason(row({ status: 'failed', error: { code: 'MEDIA_VALIDATION_FAILED', message: 'probe failed' } }))).toBe(uploadCopy.unplayableFile);
  expect(failureReason(row({ status: 'failed' }))).toBe(FAILED);
  expect(failureReason(row({ status: 'failed', error: { message: '{"err":"ffmpeg exited 1","stack":"at run (transcode.ts:88:5)"}' } }))).toBe(FAILED);
});
