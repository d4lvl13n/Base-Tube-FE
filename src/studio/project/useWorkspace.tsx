import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { studioError, thumbnailStudioApi, downloadStudioBlob } from '../../api/thumbnailStudio';
import type { StudioErrorInfo, StudioExportChoice } from '../../api/studioErrors';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { useStudioAvailableCredits } from '../../hooks/useStudioBalance';
import { useStudioCapabilities, useStudioStartAvailability } from '../../hooks/useStudioCapabilities';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import type { useStudioProject } from '../../hooks/useStudioProject';
import type { StudioFinding, StudioProfileSettings, StudioProject, StudioVersion } from '../../types/thumbnailStudio';
import type { StudioEntryState } from '../../utils/studioEntry';
import { useBrief } from '../brief/useBrief';
import { useChannelStyles } from '../brief/useChannelStyles';
import { useReferences } from '../brief/useReferences';
import { project as text } from '../copy/project';
import { fileName } from '../fileName';
import { toast } from '../ui';
import { type Tab, useProjectAddress, type View } from './address';
import { useIdeas } from './useIdeas';
import { useMaterial } from './useMaterial';
import { usePaidWork } from './usePaidWork';
import { useVersions } from './useVersions';
import { type BoardTile, boardTiles, comparison, shapeOf, versionLabel } from './versions';

export type LoadedProject = ReturnType<typeof useStudioProject> & { data: StudioProject; draft: NonNullable<ReturnType<typeof useStudioProject>['draft']> };

/** Everything one open project knows and can do. Its parts read it with `useWorkspace`. */
export function useWorkspaceState(project: LoadedProject) {
  const { data, draft } = project;
  const account = useStudioAccount();
  const navigate = useNavigate();
  const location = useLocation();
  const address = useProjectAddress();
  const { go } = address;
  const [error, setError] = useState<StudioErrorInfo | null>(null);
  const run = async (task: () => Promise<unknown>) => {
    setError(null);
    try { await task(); } catch (failure) { setError(studioError(failure)); }
  };

  // How many: as chosen on Create, else as last created here.
  const entry = (location.state as { studioEntry?: StudioEntryState } | null)?.studioEntry;
  const last = entry ?? data.lastGeneration;
  /** The fixes chosen in an audit that opened this project, until the first change is made. */
  const [chosenFixes] = useState(() => (location.state as { studioFixes?: string } | null)?.studioFixes);
  const fixes = data.versions.length === 1 ? chosenFixes : undefined;
  const [count, setCount] = useState(() => (last?.conceptCount && last.conceptCount >= 1 && last.conceptCount <= 3 ? last.conceptCount : 2));
  const [revisedId, setRevisedId] = useState<string>();

  const styles = useChannelStyles();
  const brief = useBrief({
    value: draft,
    onChange: project.setDraft,
    profile: styles.profiles.find((profile) => profile.id === draft.profile?.id && profile.version === draft.profile?.version),
    revision: data.currentRevision,
  });
  const work = usePaidWork({
    project,
    brief,
    projectId: data.id,
    count,
    revisedId,
    onCreating: () => go({ view: 'all', version: null }),
    onEditing: (version) => go({ version, view: null }),
  });
  const { operations } = work.operation;
  const references = useReferences(brief, work.operation.busy);
  const material = useMaterial(project, work);
  const ideas = useIdeas({ work, projectId: data.id, revisionId: data.currentRevisionId, dirty: project.dirty, count, onOpen: () => go({ view: 'ideas', tab: null }) });

  // The version on screen: opened by hand, else kept, else the newest.
  const [compared, setCompared] = useState<string[]>([]);
  const onArrived = useRef<(arrived: StudioVersion[]) => void>(() => undefined);
  const history = useVersions(data, (arrived) => onArrived.current(arrived));
  const { versions } = history;
  const opened = versions.find((version) => version.id === address.version);
  const kept = versions.find((version) => version.id === data.selectedVersionId);
  const current = opened ?? kept ?? versions[0];
  const parent = versions.find((version) => version.id === current?.parentVersionId);
  const comparing = comparison({ versions, current, opened: Boolean(opened), chosen: compared });
  // Work the server has in progress, until its details are read: a creation already holds its places.
  const reading = data.activeOperations.filter(({ id }) => work.operation.unreadIds.includes(id));
  const asked = reading.some(({ id }) => id === data.lastGeneration?.operationId) ? data.lastGeneration?.conceptCount ?? 0 : 0;
  const tiles = [...Array.from({ length: asked }, (_, index) => ({ key: `asked-${index}` }) as BoardTile), ...boardTiles(operations, versions, work.operation.retryLinks)];
  const ordered = tiles.flatMap(({ version }) => (version ? [version] : []));
  const creation = operations.find((operation) => !isStudioTerminal(operation.state) && operation.items.some((item) => item.action === 'generate'));

  // A version of an older page, or the image an edit came from, is fetched when it is needed.
  const { hasOlder, loadingOlder, olderFailed, loadOlder } = history;
  const missing = Boolean((address.version && !opened) || (current?.parentVersionId && !parent));
  useEffect(() => { if (missing && hasOlder && !loadingOlder && !olderFailed) void loadOlder(); }, [missing, hasOlder, loadingOlder, olderFailed, loadOlder]);

  // Where the page lands: on thumbnails to choose from, or on the one that was kept.
  const [landing, setLanding] = useState<View>(() => (asked || !data.versions.length || (!data.selectedVersionId && comparing.versions.length > 1 && !comparing.pair) ? 'all' : 'one'));
  const creating = Boolean(creation) || asked > 0;
  useEffect(() => { if (creating) setLanding('all'); }, [creating]);
  const view: View = address.view ?? (address.version ? 'one' : landing);
  // Among several thumbnails, none opened and none kept, the tools have nothing to act on yet: never a guess that costs credits.
  const target = view === 'all' && !opened && !kept && (versions.length > 1 || creating) ? undefined : current;
  const [firstTab] = useState<Tab>(() => (data.versions.length ? 'edit' : 'video'));
  // Choosing ideas is one job: the details they come from open beside them only when asked for.
  const details = address.tab === 'video' || Boolean(address.source);
  const tab: Tab = view === 'ideas' ? 'video' : address.tab ?? (address.source ? 'video' : firstTab);

  onArrived.current = (arrived) => {
    setCompared([]);
    const [newest] = arrived;
    if (newest.kind === 'generation' && !newest.parentVersionId) {
      // On the board it appears in the place it was awaited.
      if (view !== 'all') toast.success(text.delivered(arrived.length), { action: { label: text.show, onClick: () => go({ view: 'all', version: null }) } });
      return;
    }
    const follows = !current || newest.parentVersionId === current.id || newest.kind === 'import' || newest.kind === 'composition';
    if (follows) go({ version: newest.id, view: view === 'all' ? null : address.view });
    else toast.success(text.editDelivered, { action: { label: text.show, onClick: () => go({ version: newest.id, view: null }) } });
  };

  const [downloadChoice, setDownloadChoice] = useState<StudioExportChoice>({ format: 'png', size: 'original' });
  const download = async (version: StudioVersion, choice = downloadChoice) =>
    downloadStudioBlob(await thumbnailStudioApi.exportVersion(version.id, choice.format, choice.size), fileName(draft.videoTitle.trim() || data.name, choice.format === 'jpeg' ? 'jpg' : 'png'));

  const [focusBox, setFocusBox] = useState<StudioFinding['box'] | null>(null);
  const [acceptedStyle, setAcceptedStyle] = useState<Partial<StudioProfileSettings> | null>(null);
  const [stylesOpen, setStylesOpen] = useState(false);
  const { brief: saved, resolvedStyle, profileSnapshot, sourceContext } = data.currentRevision;

  return {
    account,
    project,
    data,
    draft,
    brief,
    styles,
    references,
    material,
    ideas,
    work,
    address,
    go,
    tab,
    view,
    /** What stands beside the canvas: the tools, the details of the ideas, or nothing. */
    beside: view !== 'ideas' ? 'tools' as const : details ? 'details' as const : null,
    show: (version: StudioVersion) => go({ version: version.id, view: view === 'all' ? null : address.view }),
    history,
    versions,
    /** The versions in the order of the board, for every place that lists them. */
    ordered,
    /** "Thumbnail, 10:32, 2 of 3": two made in the same minute still have their own names. */
    nameOf: (version: StudioVersion) => {
      const place = ordered.findIndex((item) => item.id === version.id);
      return place < 0 || ordered.length < 2 ? versionLabel(version) : text.position(versionLabel(version), place + 1, ordered.length);
    },
    current,
    /** What an edit, an audit or a download is about. */
    target,
    /** Thumbnails of these exact details exist: what comes next is to choose one. */
    choosing: !project.dirty && versions.some((version) => version.kind === 'generation' && version.revisionId === data.currentRevisionId),
    parent,
    tiles,
    creation,
    comparing,
    compared,
    toggleCompared: (version: StudioVersion) => setCompared((chosen) => {
      const now = chosen.length ? chosen : comparing.versions.map((item) => item.id);
      return now.includes(version.id) ? (now.length > 2 ? now.filter((id) => id !== version.id) : now) : [...now, version.id].slice(-3);
    }),
    count,
    setCount,
    revisedId,
    setRevisedId,
    fixes,
    /** Opens the title, ready to be written. */
    editTitle: () => {
      go({ tab: 'video' });
      window.setTimeout(() => document.querySelector<HTMLElement>('[data-fill="title"]')?.focus(), 60);
    },
    title: draft.videoTitle.trim() || data.name,
    /** The title tested with this version, else the one of the video. */
    titleOf: (version: StudioVersion) => version.title?.trim() || draft.videoTitle.trim() || data.name,
    setTitle: (version: StudioVersion, title: string) => run(async () => {
      const written = title.trim();
      if (written === (version.title ?? '')) return;
      await thumbnailStudioApi.setVersionTitle(version.id, written || null);
      await project.reload({ keepTyped: true });
    }),
    channel: channelName(operations, sourceContext.youtubeVideoId || data.youtubeVideoId) || profileSnapshot?.name || null,
    start: useStudioStartAvailability(),
    available: useStudioAvailableCredits(),
    checking: useStudioCapabilities().data?.validation !== false,
    /** A click is being handled, or the project cannot take one. */
    blocked: work.operation.busy || reading.length > 0 || references.busy || Boolean(material.busy) || Boolean(project.saveError),
    keep: (version: StudioVersion) => run(() => project.save({ selectedVersionId: version.id })),
    applyStyle: (applyProfile: StudioProject['currentRevision']['briefInput']['profile']) => project.save({ applyProfile }),
    download,
    downloadChoice,
    setDownloadChoice,
    focusBox,
    setFocusBox,
    stylesOpen,
    closeStyles: () => { setStylesOpen(false); setAcceptedStyle(null); },
    acceptedStyle,
    openStyles: (settings: Partial<StudioProfileSettings> | null = null) => { setAcceptedStyle(settings); setStylesOpen(true); },
    /** The look of a thumbnail with the settings it was made with, as a new channel style. */
    saveLook: (version: StudioVersion) => {
      setAcceptedStyle({ styleAssetId: version.assetId, style: resolvedStyle, language: saved.language, rules: saved.rules, textMode: saved.text.mode === 'none' ? 'none' : 'suggest' });
      setStylesOpen(true);
    },
    reuseLook: (version: StudioVersion) => navigate('/ai-thumbnails/generate', { state: { studioStyle: { account, assetId: version.assetId } } }),
    run,
    error,
    dismissError: () => setError(null),
    shape: current ? shapeOf(current) : draft.outputFormat,
  };
}

/** The name of the YouTube channel the project's video was read from. */
function channelName(operations: ReturnType<typeof usePaidWork>['operation']['operations'], videoId?: string | null) {
  for (const operation of operations)
    for (const { artifact } of operation.items)
      if (artifact?.kind === 'youtube_source' && artifact.metadata.videoId === videoId) return artifact.metadata.channelTitle;
  return null;
}

export type Workspace = ReturnType<typeof useWorkspaceState>;

const Context = createContext<Workspace | null>(null);

export function WorkspaceProvider({ value, children }: { value: Workspace; children: React.ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useWorkspace(): Workspace {
  const value = useContext(Context);
  if (!value) throw new Error('useWorkspace needs a WorkspaceProvider');
  return value;
}
