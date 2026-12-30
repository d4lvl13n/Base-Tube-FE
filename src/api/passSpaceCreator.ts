import api from './index';
import type { PassVideosResponse } from '../types/creatorBusiness';
import type {
  AddFileRequest,
  AddLinkRequest,
  CompleteFileRequest,
  CreatorDiscussionPage,
  CreatorFileResult,
  CreatorFiles,
  DiscussionSettings,
  EditFileRequest,
  FileUpload,
  FileUploadStarted,
  NoteState,
  PassUpdateState,
  ReplaceFileRequest,
} from '../types/passSpace';

/**
 * What a creator does with the inside of a pass: the order and the words of its videos, its files,
 * its note, the email to its holders, its discussion. Shapes: src/types/passSpace.ts.
 * A refusal keeps the axios error: `hubError` reads its code.
 */
const pathOf = (passId: string) => `/api/v1/creator/business/passes/${encodeURIComponent(passId)}`;
const fileOf = (passId: string, fileId: string) => `${pathOf(passId)}/files/${encodeURIComponent(fileId)}`;

type Method = 'get' | 'post' | 'put' | 'patch';
async function ask<T>(method: Method, url: string, data?: object, params?: object): Promise<T> {
  const response = await api.request<{ success: true; data: T }>({ method, url, data, params });
  return response.data.data;
}

/** Every video of the pass, once. 409 ORDER_STALE when the list changed meanwhile. */
export const orderPassVideos = (passId: string, videoIds: string[]) =>
  ask<PassVideosResponse>('put', `${pathOf(passId)}/videos/order`, { videoIds });
export const describePassVideo = (passId: string, videoId: string, description: string | null) =>
  ask<PassVideosResponse>('patch', `${pathOf(passId)}/videos/${encodeURIComponent(videoId)}`, { description });

export const getPassNote = (passId: string) => ask<NoteState>('get', `${pathOf(passId)}/note`);
/** An empty text removes the note. */
export const savePassNote = (passId: string, body: string) => ask<NoteState>('put', `${pathOf(passId)}/note`, { body });

export const getPassUpdate = (passId: string) => ask<PassUpdateState>('get', `${pathOf(passId)}/update`);
/** "Don't send". 409 UPDATE_NOT_PENDING when it is too late. */
export const cancelPassUpdate = (passId: string, updateId: number) =>
  ask<PassUpdateState>('post', `${pathOf(passId)}/update/cancel`, { updateId });

export const getPassFiles = (passId: string) => ask<CreatorFiles>('get', `${pathOf(passId)}/files`);
export const addPassFile = (passId: string, body: AddFileRequest) => ask<FileUploadStarted>('post', `${pathOf(passId)}/files`, body);
export const replacePassFile = (passId: string, fileId: string, body: ReplaceFileRequest) =>
  ask<FileUploadStarted>('post', `${fileOf(passId, fileId)}/replace`, body);
/** New addresses for an upload that is not finished. */
export const signPassFileParts = (passId: string, fileId: string) =>
  ask<{ upload: FileUpload }>('post', `${fileOf(passId, fileId)}/parts`);
/** Can be sent again safely. */
export const completePassFile = (passId: string, fileId: string, body: CompleteFileRequest) =>
  ask<CreatorFileResult>('post', `${fileOf(passId, fileId)}/complete`, body);
export const cancelPassFile = (passId: string, fileId: string) => ask<CreatorFiles>('post', `${fileOf(passId, fileId)}/cancel`);
export const addPassLink = (passId: string, body: AddLinkRequest) => ask<CreatorFileResult>('post', `${pathOf(passId)}/files/links`, body);
export const editPassFile = (passId: string, fileId: string, body: EditFileRequest) =>
  ask<CreatorFileResult>('patch', fileOf(passId, fileId), body);
/** 409 FILE_PROMISED once the pass has been sold. */
export const removePassFile = (passId: string, fileId: string) => ask<CreatorFiles>('post', `${fileOf(passId, fileId)}/remove`);
export const orderPassFiles = (passId: string, fileIds: string[]) => ask<CreatorFiles>('put', `${pathOf(passId)}/files/order`, { fileIds });

export type DiscussionFilter = CreatorDiscussionPage['filter'];
export const getCreatorDiscussion = (passId: string, filter: DiscussionFilter, cursor?: string) =>
  ask<CreatorDiscussionPage>('get', `${pathOf(passId)}/discussion`, undefined, { filter, ...(cursor && { cursor }) });
export const saveDiscussionSettings = (passId: string, settings: DiscussionSettings) =>
  ask<DiscussionSettings>('put', `${pathOf(passId)}/discussion/settings`, settings);
