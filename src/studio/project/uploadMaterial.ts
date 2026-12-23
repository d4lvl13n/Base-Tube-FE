import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { StudioRequestError } from '../../api/studioErrors';
import { files } from '../copy/files';

const SCRIPT_BYTES = 1024 * 1024;
const IMAGE_BYTES = 10 * 1024 * 1024;

/** Uploads a file. A refusal for its size says what to do, before it is sent when the browser can tell. */
export async function uploadMaterial(file: File, purpose: 'script' | 'source_image') {
  const refuse = (message: string): never => { throw new StudioRequestError('FILE_TOO_LARGE', message); };
  if (purpose === 'source_image' && file.size > IMAGE_BYTES) refuse(files.imageTooLarge);
  if (purpose === 'script' && file.size > SCRIPT_BYTES) refuse(files.scriptOverSize);
  try {
    return await thumbnailStudioApi.upload(file, purpose);
  } catch (failure) {
    // Under 1 MB, the server's only refusal of a script for its size is its number of characters.
    if (purpose === 'script' && (failure as { response?: { status?: number } })?.response?.status === 413) return refuse(files.scriptOverLength);
    throw failure;
  }
}
