import api from './index';
import type {
  DeleteMessageResult,
  DiscussionPage,
  DiscussionThread,
  EmailsState,
  MessageResult,
  MyDiscussions,
  OpenedFile,
  PassSpace,
  PassSpaceErrorCode,
  PostMessageRequest,
  ReportResult,
} from '../types/passSpace';
import { serverErrorBody } from '../utils/plainApiError';

/** What a holder reads and does in the space of a pass (`/api/v1/pass-space/:passId`). The creator's side is in `passSpaceCreator`. */
const at = (passId: string, rest = '') => `/api/v1/pass-space/${encodeURIComponent(passId)}${rest}`;
const answer = async <T>(request: Promise<{ data: { data: T } }>): Promise<T> => (await request).data.data;

export const passSpaceApi = {
  /** The page in one request. */
  get: (passId: string) => answer<PassSpace>(api.get(at(passId))),
  setEmails: (passId: string, on: boolean) => answer<EmailsState>(api.put(at(passId, '/emails'), { on })),

  /** Of all the passes the person holds. */
  mine: (filter: MyDiscussions['filter'], cursor?: string) => answer<MyDiscussions>(api.get('/api/v1/pass-space/discussions', { params: { filter, ...(cursor && { cursor }) } })),
  readMine: (at: string) => answer<{ read: true }>(api.post('/api/v1/pass-space/discussions/read', { at })),

  threads: (passId: string, cursor?: string) => answer<DiscussionPage>(api.get(at(passId, '/discussion'), { params: cursor ? { cursor } : {} })),
  /** The whole thread of a message, whether it started it or answers in it. */
  thread: (passId: string, messageId: number) => answer<{ thread: DiscussionThread }>(api.get(at(passId, `/discussion/${messageId}`))).then(({ thread }) => thread),
  post: (passId: string, message: PostMessageRequest) => answer<MessageResult>(api.post(at(passId, '/discussion'), message)),
  edit: (passId: string, messageId: number, body: string) => answer<MessageResult>(api.patch(at(passId, `/discussion/${messageId}`), { body })),
  remove: (passId: string, messageId: number) => answer<DeleteMessageResult>(api.delete(at(passId, `/discussion/${messageId}`))),

  /** An address made for this press: a file's lasts 60 seconds. */
  openFile: (passId: string, fileId: string) => answer<OpenedFile>(api.post(at(passId, `/files/${encodeURIComponent(fileId)}/open`))),

  reportMessage: (passId: string, messageId: number, reason: string) => answer<ReportResult>(api.post(at(passId, `/discussion/${messageId}/report`), { reason })),
  reportFile: (passId: string, fileId: string, reason: string) => answer<ReportResult>(api.post(at(passId, `/files/${encodeURIComponent(fileId)}/report`), { reason })),
  reportNote: (passId: string, reason: string) => answer<ReportResult>(api.post(at(passId, '/note/report'), { reason })),
};

const responseOf = (error: unknown) => (error as { response?: { data?: unknown } } | null)?.response;

/** Why the server refused, or null when it did not say. */
export const passSpaceErrorCode = (error: unknown) => serverErrorBody(responseOf(error)?.data).code as PassSpaceErrorCode | null;
/** The server's own sentence, for limits: only it knows how long to wait. */
export const passSpaceErrorText = (error: unknown) => serverErrorBody(responseOf(error)?.data).message;
/** The person no longer has the pass: resold, refunded or disputed. */
export const lostThePass = (error: unknown) => ['PASS_REQUIRED', 'PASS_NOT_FOUND'].includes(passSpaceErrorCode(error) ?? '');
