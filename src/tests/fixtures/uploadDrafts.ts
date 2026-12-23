import type { CreatorDraftView } from '@basetube/api';
import type { DraftRuntime, DraftWorkspaceApi, WorkspaceDraft } from '../../hooks/useDraftWorkspace';
import type { UploadQueueApi, UploadQueueViewEntry } from '../../hooks/useUploadQueue';
import type { DraftWorkspaceRecord } from '../../lib/uploads/draftWorkspaceStore';

const NOW = '2026-08-28T10:00:00.000Z';

export function entry(over: Partial<UploadQueueViewEntry> = {}): UploadQueueViewEntry {
  return {
    localId: 'local-1', clientAttemptId: 'attempt-1', uploadId: 'upload-1', channelId: 7, title: 'clip', description: null, isPublic: false, tags: null,
    filename: 'clip.mp4', sizeBytes: 1024, lastModified: 1, contentType: 'video/mp4', partSizeBytes: null, partCount: null, completedParts: [],
    status: 'uploading', progress: 20, errorCode: null, errorMessage: null, retryAt: null, videoId: null, videoStatus: null, createdAt: NOW, updatedAt: NOW, file: null,
    ...over,
  } as UploadQueueViewEntry;
}

export function queue(over: Partial<UploadQueueApi> = {}): UploadQueueApi {
  return {
    entries: [], paused: false, hydrated: true, persistenceError: null, selectionNotice: null, actionError: null, activeCount: 0, remainingSessionSlots: 50,
    cancellingIds: new Set(), heldElsewhereIds: new Set(), authRequired: false,
    setPaused: jest.fn(), reselectFiles: jest.fn(async () => {}), abortEntry: jest.fn(async () => true), retryEntry: jest.fn(async () => {}),
    replaceAttempt: jest.fn(async () => {}), removeEntry: jest.fn(async () => {}), dismissSelectionNotice: jest.fn(), clearFinished: jest.fn(async () => {}),
    verifyEntry: jest.fn(async () => {}),
    ...over,
  } as unknown as UploadQueueApi;
}

export function server(over: Partial<CreatorDraftView> = {}): CreatorDraftView {
  return {
    id: 'd1', revision: 1, channelId: 1, title: 'First video', description: null, tags: null, publicationState: 'draft', uploadId: 'upload-1', videoId: 42,
    uploadState: null, videoStatus: null, transferConfirmed: true, playbackReady: true, thumbnail: { assetId: null, source: 'automatic', ready: false },
    canPublish: true, publishBlockers: [], recovery: { action: 'none', code: null, retryAfterSeconds: null }, updatedAt: NOW,
    ...over,
  } as CreatorDraftView;
}

type Over = Omit<Partial<WorkspaceDraft>, 'record' | 'runtime'> & { record?: Partial<DraftWorkspaceRecord>; runtime?: Partial<DraftRuntime> };
/** A processed draft, ready to publish, unless told otherwise. */
export function draft({ record, runtime, ...over }: Over = {}): WorkspaceDraft {
  return {
    key: 'k1',
    entry: null,
    ...over,
    record: {
      clientDraftId: over.key ?? 'k1', draftId: 'd1', channelId: 1, filename: 'first.mp4', desired: { title: 'First video', description: null, tags: null },
      pending: null, server: server(), thumbnail: null, publication: null, createdAt: NOW, updatedAt: NOW, ...record,
    },
    runtime: {
      create: 'idle', createError: null, save: 'idle', saveError: null, conflict: null, publish: 'idle', publishError: null, publishedJustNow: false,
      deleting: false, deleteError: null, gone: false, persistFailed: false, ...runtime,
    },
  };
}

export function workspace(over: Partial<DraftWorkspaceApi> = {}): DraftWorkspaceApi {
  return {
    activate: jest.fn(), hydrated: true, preview: () => null, loadPreview: jest.fn(async () => {}), durable: true, items: [], listError: null, hasMore: false,
    loadMore: jest.fn(async () => {}), retryList: jest.fn(async () => {}), selectedKey: null, select: jest.fn(), open: jest.fn(async () => 'k1'), findByDraftId: () => undefined,
    addFiles: jest.fn(async () => ({ added: [], rejected: [] })), edit: jest.fn(), commit: jest.fn(), retrySave: jest.fn(), resolveConflict: jest.fn(async () => {}),
    chooseThumbnailFile: jest.fn(async () => ({ ok: true, message: null })), chooseAiThumbnail: jest.fn(async () => ({ ok: true, message: null })),
    chooseAutomaticThumbnail: jest.fn(), retryThumbnail: jest.fn(), thumbnailPreviewUrl: () => null, publish: jest.fn(async () => {}), unpublish: jest.fn(async () => {}),
    verifyPublication: jest.fn(), deleteDraft: jest.fn(async () => true), attachFile: jest.fn(async () => null), waitingForFile: [],
    resumeWithFiles: jest.fn(async () => ({ resumed: 0, restarted: 0, unmatched: [] })), retryProcessing: jest.fn(async () => null), retryCreate: jest.fn(),
    dismiss: jest.fn(), atRisk: false, readiness: () => ({ ready: true, blockers: [] }),
    ...over,
  } as DraftWorkspaceApi;
}

export function file(name: string, size = 1024, type = 'video/mp4'): File {
  const made = new File(['x'], name, { type });
  Object.defineProperty(made, 'size', { value: size });
  return made;
}
