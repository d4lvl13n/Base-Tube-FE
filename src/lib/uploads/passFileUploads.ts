import { useMemo, useSyncExternalStore } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { abortableSleep } from '@basetube/api';
import { addPassFile, cancelPassFile, completePassFile, getPassFiles, removePassFile, replacePassFile, signPassFileParts } from '../../api/passSpaceCreator';
import type { CreatorFile, CreatorFiles, FileUpload } from '../../types/passSpace';
import { plainApiError } from '../../utils/plainApiError';
import { queryKeys } from '../../utils/queryKeys';
import { putPart } from './putPart';

/*
 * The files a creator is sending to a pass. They live outside the page: going somewhere else in the
 * Creator Hub stops nothing, and closing the tab asks first.
 *
 * One file at a time, three parts at a time. The server opens the upload and signs an address per
 * part, the browser sends the parts straight to storage, then the server puts them together.
 */
const PARTS_AT_ONCE = 3;
const TRIES = 3;
const waitBefore = (attempt: number) => 1_000 * 4 ** (attempt - 1);

export interface PassUpload {
  id: string;
  passId: string;
  file: File;
  /** What the creator calls it: its title, or the name of the file that replaces another. */
  name: string;
  description: string | null;
  fileName: string;
  /** Its line in the pass; null until the server made it. */
  fileId: string | null;
  /** It takes the place of the file of that line. */
  replaces: boolean;
  state: 'waiting' | 'sending' | 'checking' | 'failed';
  /** 0 to 100. */
  percent: number;
  /** Why it failed. */
  error: unknown;
  /** False when the same file would be refused again. */
  canRetry: boolean;
}

interface Job {
  client: QueryClient;
  stop: AbortController;
  /** The server has this upload open. */
  open: boolean;
  /** The server was asked to finish and its answer was lost: it may be done. */
  unconfirmed: boolean;
  /** Replacing: the name the server kept for the new file. */
  newFileName?: string;
  /** The receipts of the parts that arrived, by number. They survive a failure. */
  receipts: Map<number, string>;
}

let uploads: readonly PassUpload[] = [];
const jobs = new Map<string, Job>();
const listeners = new Set<() => void>();
let lastId = 0;
let sending = false;

const ask = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };

function show(next: readonly PassUpload[]) {
  uploads = next;
  if (uploads.some(({ state }) => state !== 'failed')) window.addEventListener('beforeunload', ask);
  else window.removeEventListener('beforeunload', ask);
  listeners.forEach((listener) => listener());
}
const find = (id: string) => uploads.find((one) => one.id === id);
const patch = (id: string, changes: Partial<PassUpload>) => show(uploads.map((one) => (one.id === id ? { ...one, ...changes } : one)));
const drop = (id: string) => { jobs.delete(id); show(uploads.filter((one) => one.id !== id)); };

/** The server closed this upload: only a new one can follow. */
const GIVEN_UP = new Set(['UPLOAD_NOT_FOUND', 'FILE_SIZE_MISMATCH', 'FILE_TYPE_REFUSED']);
const codeOf = (error: unknown) => plainApiError(error).code;
/** No answer, or a failure on the server's side: the same request can be sent again. */
const unanswered = (error: unknown) => { const { status } = plainApiError(error); return status === null || status >= 500; };

// --- the list on the page ------------------------------------------------------------------------

type Change = (files: CreatorFile[]) => CreatorFile[];
const changeList = (client: QueryClient, passId: string, change: Change) =>
  client.setQueryData<CreatorFiles>(queryKeys.passSpaceCreator.files(passId), (list) => list && { ...list, files: change(list.files) });

const withFile = (file: CreatorFile): Change => (files) =>
  files.some(({ id }) => id === file.id) ? files.map((one) => (one.id === file.id ? file : one)) : [...files, file];

/** After a change of the files: the list, the email that announces them and the page people see. */
export const refreshFiles = (client: QueryClient, passId: string) => Promise.all(
  [queryKeys.passSpaceCreator.files(passId), queryKeys.passSpaceCreator.update(passId), ['pass', passId]].map((queryKey) => client.invalidateQueries({ queryKey })),
);

// --- sending -------------------------------------------------------------------------------------

/** Every part that has not arrived yet. When one is lost for good, those on their way still finish: they are not sent twice. */
async function sendParts(file: File, first: FileUpload, receipts: Map<number, string>, sign: () => Promise<FileUpload>, onPercent: (percent: number) => void, signal: AbortSignal) {
  let addresses = first;
  let signing: Promise<FileUpload> | null = null;
  const signAgain = async (old: FileUpload) => {
    if (addresses !== old) return;
    signing ??= sign().finally(() => { signing = null; });
    addresses = await signing;
  };
  const partOf = (number: number) => file.slice((number - 1) * first.partBytes, Math.min(number * first.partBytes, file.size));
  const onTheWay = new Map<number, number>();
  const report = () => {
    let bytes = 0;
    receipts.forEach((_, number) => { bytes += partOf(number).size; });
    onTheWay.forEach((sent) => { bytes += sent; });
    onPercent(Math.min(100, Math.floor((bytes / file.size) * 100)));
  };

  const sendOne = async (number: number) => {
    for (let attempt = 1; ; attempt += 1) {
      const used = addresses;
      try {
        const { url } = used.parts.find(({ partNumber }) => partNumber === number)!;
        const receipt = await putPart(url, partOf(number), (sent) => { onTheWay.set(number, sent); report(); }, signal);
        onTheWay.delete(number);
        receipts.set(number, receipt);
        return report();
      } catch (error) {
        onTheWay.delete(number);
        if (signal.aborted || attempt >= TRIES) throw error;
        await abortableSleep(waitBefore(attempt), signal);
        const status = (error as { status?: number | null }).status;
        if (status === 401 || status === 403 || Date.now() > Date.parse(used.expiresAt)) await signAgain(used);
      }
    }
  };

  const left = first.parts.map(({ partNumber }) => partNumber).filter((number) => !receipts.has(number));
  const failures: unknown[] = [];
  const worker = async () => {
    while (left.length && !failures.length) await sendOne(left.shift()!).catch((error) => { failures.push(error); });
  };
  report();
  await Promise.all(Array.from({ length: PARTS_AT_ONCE }, worker));
  if (failures.length) throw failures[0];
}

/** The server's side of an upload: the one already open, or a new one. Null when the file turns out to be there. */
async function openUpload(one: PassUpload, job: Job): Promise<{ fileId: string; upload: FileUpload } | null> {
  const { passId, name, description, fileName, file, replaces } = one;
  if (job.open && one.fileId) {
    try {
      return { fileId: one.fileId, upload: (await signPassFileParts(passId, one.fileId)).upload };
    } catch (error) {
      if (codeOf(error) !== 'UPLOAD_NOT_FOUND') throw error;
      job.open = false;
    }
    if (job.unconfirmed) {
      const line = (await getPassFiles(passId)).files.find(({ id }) => id === one.fileId);
      if (line?.status === 'ready' && !line.replacement && (!replaces || (line.fileName === job.newFileName && line.sizeBytes === file.size))) return null;
    }
  }
  job.receipts.clear();
  job.unconfirmed = false;
  // The line of a failed upload is of no use any more: a new one takes over.
  if (one.fileId && !replaces) {
    const old = one.fileId;
    patch(one.id, { fileId: null });
    changeList(job.client, passId, (files) => files.filter(({ id }) => id !== old));
    await removePassFile(passId, old).catch(() => undefined);
  }
  const sent = { fileName, sizeBytes: file.size };
  const started = replaces && one.fileId ? await replacePassFile(passId, one.fileId, sent) : await addPassFile(passId, { name, description, ...sent });
  if (job.stop.signal.aborted) {
    // Cancelled while the server was opening it.
    await cancelPassFile(passId, started.file.id).catch(() => undefined);
    void refreshFiles(job.client, passId);
    throw new DOMException('Aborted', 'AbortError');
  }
  job.open = true;
  job.newFileName = started.file.replacement?.fileName ?? fileName;
  patch(one.id, { fileId: started.file.id });
  changeList(job.client, passId, withFile(started.file));
  return { fileId: started.file.id, upload: started.upload };
}

async function finish(passId: string, fileId: string, job: Job): Promise<CreatorFile> {
  const parts = Array.from(job.receipts, ([partNumber, etag]) => ({ partNumber, etag })).sort((a, b) => a.partNumber - b.partNumber);
  for (let attempt = 1; ; attempt += 1) {
    try {
      return (await completePassFile(passId, fileId, { parts })).file;
    } catch (error) {
      if (!unanswered(error)) {
        // Some parts are missing, or the server gave this upload up: the next try sends the file again.
        const code = codeOf(error) ?? '';
        if (code === 'INVALID_BODY') job.receipts.clear();
        if (GIVEN_UP.has(code)) job.open = false;
        throw error;
      }
      job.unconfirmed = true;
      if (attempt >= TRIES) throw error;
      await abortableSleep(waitBefore(attempt));
    }
  }
}

async function send(one: PassUpload): Promise<void> {
  const job = jobs.get(one.id)!;
  const { signal } = job.stop;
  patch(one.id, { state: 'sending' });
  try {
    const opened = await openUpload(one, job);
    if (opened) {
      const { fileId, upload } = opened;
      const sign = async () => (await signPassFileParts(one.passId, fileId)).upload;
      await sendParts(one.file, upload, job.receipts, sign, (percent) => { if (find(one.id)?.percent !== percent) patch(one.id, { percent }); }, signal);
      patch(one.id, { state: 'checking' });
      const file = await finish(one.passId, fileId, job);
      // Stopped or overtaken in another tab: the server answers with the file that stayed.
      if (one.replaces && (file.fileName !== job.newFileName || file.sizeBytes !== one.file.size)) {
        job.open = false;
        throw new Error('Not replaced');
      }
      changeList(job.client, one.passId, withFile(file));
    }
    drop(one.id);
    void refreshFiles(job.client, one.passId);
  } catch (error) {
    if (signal.aborted) return;
    patch(one.id, { state: 'failed', error, canRetry: codeOf(error) !== 'FILE_TYPE_REFUSED' });
    void refreshFiles(job.client, one.passId);
  }
}

async function sendAll(): Promise<void> {
  if (sending) return;
  sending = true;
  for (let next = uploads.find(({ state }) => state === 'waiting'); next; next = uploads.find(({ state }) => state === 'waiting')) await send(next);
  sending = false;
}

// --- what the page can do ------------------------------------------------------------------------

export interface FileToSend {
  file: File;
  fileName: string;
  /** The title buyers see. A file that replaces another keeps the one it had. */
  name?: string;
  description?: string | null;
}

/** `replacing`: the line whose file this one takes the place of. */
export function sendPassFiles(client: QueryClient, passId: string, files: readonly FileToSend[], replacing?: string): void {
  const added = files.map(({ file, fileName, name = fileName, description = null }): PassUpload => {
    const id = `upload-${lastId += 1}`;
    jobs.set(id, { client, stop: new AbortController(), open: false, unconfirmed: false, receipts: new Map() });
    return { id, passId, file, name, description, fileName, fileId: replacing ?? null, replaces: Boolean(replacing), state: 'waiting', percent: 0, error: null, canRetry: true };
  });
  show([...uploads, ...added]);
  void sendAll();
}

export function retryPassFile(id: string): void {
  if (find(id)?.state !== 'failed') return;
  patch(id, { state: 'waiting', error: null });
  void sendAll();
}

/** Stops an upload and takes away what the server kept of it. Rejects when the server did not confirm. */
export async function cancelPassUpload(id: string): Promise<void> {
  const one = find(id);
  const job = jobs.get(id);
  if (!one || !job || one.state === 'checking') return;
  job.stop.abort();
  drop(id);
  // Nothing is open on the server, or what is being opened is closed as soon as it answers.
  if (!one.fileId || (one.replaces && !job.open)) return;
  await clearUnfinished(job.client, one.passId, one.fileId, one.replaces);
}

/** Takes away an upload, or a replacement, that is not finished: this tab's, or one left by another. */
export async function clearUnfinished(client: QueryClient, passId: string, fileId: string, replacement: boolean): Promise<void> {
  changeList(client, passId, (files) => (replacement ? files.map((file) => (file.id === fileId ? { ...file, replacement: null } : file)) : files.filter(({ id }) => id !== fileId)));
  try {
    await cancelPassFile(passId, fileId);
  } catch (error) {
    if (codeOf(error) !== 'UPLOAD_NOT_FOUND') throw error;
    // It had failed on the server: only its line is left.
    const line = (await getPassFiles(passId)).files.find((file) => file.id === fileId);
    if (line?.status === 'failed') await removePassFile(passId, fileId);
  } finally {
    void refreshFiles(client, passId);
  }
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

/** The uploads of one pass, those of the account that is signed in. */
export function usePassUploads(passId: string): readonly PassUpload[] {
  const client = useQueryClient();
  const all = useSyncExternalStore(subscribe, () => uploads);
  return useMemo(() => all.filter((one) => one.passId === passId && jobs.get(one.id)?.client === client), [all, passId, client]);
}
