import { putBlobWithProgress } from '@basetube/api';

/** One part of a file, straight to its storage address. Resolves to the receipt (ETag) the server asks for at the end. */
export async function putPart(url: string, part: Blob, onSent: (bytes: number) => void, signal: AbortSignal): Promise<string> {
  const { etag } = await putBlobWithProgress(
    { partNumber: 1, method: 'PUT', url, requiredHeaders: {}, uaManagedSignedHeaders: { 'content-length': String(part.size) } },
    part,
    onSent,
    signal,
  );
  if (!etag) throw new Error('The storage gave no ETag: its CORS rule must expose it.');
  return etag;
}
