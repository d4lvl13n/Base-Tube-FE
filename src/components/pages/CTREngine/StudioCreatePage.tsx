import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Layers } from 'lucide-react';
import AIThumbnailsLayout from './AIThumbnailsLayout';
import type useCTREngine from '../../../hooks/useCTREngine';
import { thumbnailStudioApi, studioError } from '../../../api/thumbnailStudio';
import type { StudioErrorInfo } from '../../../api/studioErrors';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { notifyStudioUsageChanged } from '../../../hooks/useStudioBalance';
import { useStudioCapabilities, useStudioStartAvailability } from '../../../hooks/useStudioCapabilities';
import { invalidateStudioProjectLists } from '../../../hooks/useStudioProject';
import { emptyStudioBrief } from '../../../types/thumbnailStudio';
import { auditReference } from '../../../utils/studioAudit';
import { clearStudioCreationKey, studioCreationKey } from '../../../utils/studioCreation';
import {
  clearStudioCreateDraft,
  clearStudioDraft,
  isEmptyStudioCreateDraft,
  loadStudioCreateDraft,
  loadStudioDraft,
  saveStudioCreateDraft,
  type StudioCreateDraft,
} from '../../../utils/studioDraft';
import { studioBriefFromDraft, studioVideoId, type StudioEntryState } from '../../../utils/studioEntry';
import { followGeneration } from '../../../utils/studioGeneration';
import { withStudioLanguage } from '../../../utils/studioLanguage';
import { studioItemCredits } from '../../../utils/studioPricing';
import { useBrief } from '../../../studio/brief/useBrief';
import { useChannelStyles } from '../../../studio/brief/useChannelStyles';
import { MAX_PHOTOS, useReferences } from '../../../studio/brief/useReferences';
import { SavedTemplatesMenu } from '../../../studio/compose/SavedTemplates';
import { brief as briefText } from '../../../studio/copy/brief';
import { create as text } from '../../../studio/copy/create';
import { ideas as ideasText } from '../../../studio/copy/ideas';
import { AuditNotice } from '../../../studio/create/AuditNotice';
import { Composer } from '../../../studio/create/Composer';
import { CreateFrame, useTemplateFill } from '../../../studio/create/CreateFrame';
import { CreateOptions } from '../../../studio/create/CreateAction';
import { brokenYoutubeLink, youtubeLink } from '../../../studio/create/youtube';
import { uploadMaterial } from '../../../studio/project/uploadMaterial';
import { Tip } from '../../../studio/tips/Tip';
import { Button, ButtonLink, Notice, Price, YouTubeLogo } from '../../../studio/ui';
import { useViewport } from '../../../studio/useViewport';
import { StudioErrorText } from './components/studio/StudioErrorDetail';
import { StudioCreditsScope, StudioPaidAction } from './components/studio/StudioPaidAction';

/** What the box starts with: the text written before signing up, an idea from a link, or this tab's draft. */
function firstDraft(account: string, params: URLSearchParams, visitor: ReturnType<typeof loadStudioDraft>): StudioCreateDraft | null {
  if (visitor && (params.has('draft') || !params.has('prompt'))) {
    const { draft } = visitor;
    return { audit: draft.audit, brief: studioBriefFromDraft(draft), count: draft.count };
  }
  if (params.has('prompt')) return { brief: { ...emptyStudioBrief(), videoTitle: params.get('prompt')!.slice(0, 500) }, count: 2 };
  return loadStudioCreateDraft(account);
}

/** What a new project starts from: what is sent with it, where it opens, and what it reads on arrival. */
interface Start {
  input?: Partial<Parameters<typeof thumbnailStudioApi.createProject>[0]>;
  search: string;
  entry?: StudioEntryState;
}

/** Create, for an account: one click on the priced button makes the project and its thumbnails. */
export default function StudioCreatePage({ access }: { access: ReturnType<typeof useCTREngine> }) {
  const account = useStudioAccount();
  const phone = useViewport() === 'phone';
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  const [visitorDraft] = useState(() => loadStudioDraft(params.get('draft')));
  const [kept] = useState(() => firstDraft(account, params, visitorDraft));
  const [audit, setAudit] = useState(kept?.audit);
  const reviewedVideo = audit?.videoId || studioVideoId(params.get('video'));
  // A downloaded version supplies one owned reference, never its title, people or instructions.
  const reuse = location.state?.studioStyle;
  const styleAssetId: string | undefined = reuse?.account === account && typeof reuse.assetId === 'string' ? reuse.assetId : undefined;
  const [offeredStyle, setOfferedStyle] = useState(kept ? styleAssetId : undefined);
  const [written, setValue] = useState(() => {
    if (kept) return kept.brief;
    const initial = emptyStudioBrief();
    if (styleAssetId) initial.overrides.styleAssetId = styleAssetId;
    return initial;
  });
  const [count, setCount] = useState(kept?.count || 2);
  const [noStyle, setNoStyle] = useState(kept?.noStyle ?? false);
  // Every new thumbnail follows the default channel style until another choice is made, and a chosen one as it is today.
  const styles = useChannelStyles();
  const channelStyle = styles.profiles.find((profile) => profile.isDefault && !profile.readOnly);
  const style = written.profile ? styles.profiles.find((profile) => profile.id === written.profile?.id) : noStyle ? undefined : channelStyle;
  const value = useMemo(() => (style ? { ...written, profile: { id: style.id, version: style.version } } : written), [written, style]);
  useEffect(() => {
    if (!reuse) return;
    const state = { ...location.state };
    delete state.studioStyle;
    navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state });
  }, [reuse, location, navigate]);

  // The text survives a reload of this tab until its project exists.
  const [unsaved, setUnsaved] = useState(false);
  // The default channel style is there from the start: alone, it is nothing the creator wrote.
  const empty = isEmptyStudioCreateDraft({ brief: style && style === channelStyle ? { ...value, profile: null } : value, count, audit, noStyle });
  useEffect(() => {
    if (empty) clearStudioCreateDraft(account);
    else if (!saveStudioCreateDraft(account, { brief: value, count, audit, noStyle })) { setUnsaved(true); return; }
    setUnsaved(false);
    if (visitorDraft) clearStudioDraft(visitorDraft.id);
  }, [account, empty, value, count, audit, noStyle, visitorDraft]);
  // The link's idea is used once, after it is saved. A reload then restores the edits.
  useEffect(() => {
    if (!params.has('prompt') && !params.has('site_ref')) return;
    const next = new URLSearchParams(params);
    next.delete('prompt');
    next.delete('site_ref');
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: location.state });
  }, [params, navigate, location]);

  const brief = useBrief({ value, onChange: setValue, profile: style });
  const [busy, setBusy] = useState(false);
  const references = useReferences(brief, busy);
  const template = useTemplateFill(brief);
  const [error, setError] = useState<StudioErrorInfo | null>(null);
  const creating = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  const [attaching, setAttaching] = useState(false);
  const [attachFailed, setAttachFailed] = useState(false);
  const attach = async (src: string) => {
    if (busy || attaching || references.busy || value.subjectAssetIds.length >= MAX_PHOTOS) return;
    setAttaching(true);
    setAttachFailed(false);
    try {
      const file = await auditReference(src);
      if (!mounted.current) return;
      const asset = await thumbnailStudioApi.upload(file, 'subject');
      if (!mounted.current) return;
      references.remember(asset);
      setValue((current) => ({ ...current, subjectAssetIds: [...current.subjectAssetIds, asset.id] }));
      setAudit((current) => current && { ...current, image: undefined });
    } catch { if (mounted.current) setAttachFailed(true); }
    finally { if (mounted.current) setAttaching(false); }
  };

  const clear = () => {
    clearStudioCreateDraft(account);
    setAudit(undefined);
    setOfferedStyle(undefined);
    setError(null);
    if (params.has('video') || params.has('draft')) navigate(location.pathname, { replace: true });
    setNoStyle(false);
    setValue(emptyStudioBrief());
    setCount(2);
  };

  // The price on the button: the catalog the server prices with, else the one read with the balance.
  const usage = access.usageAccess;
  const pricing = useStudioCapabilities().data?.pricing ?? (usage?.mode === 'credits' ? usage.pricing : null);
  const unit = studioItemCredits(pricing, 'generate');
  const credits = unit === null ? null : unit * count;
  const start = useStudioStartAvailability();
  const available = usage?.mode === 'credits' ? usage.creditInfo.available : undefined;
  const short = credits !== null && available !== undefined && available < credits;
  const hasTitle = Boolean(value.videoTitle.trim());
  const waiting = attaching || references.busy;
  /** Only a web address: the video behind it is read first, free. */
  const link = youtubeLink(value.videoTitle);
  const videoId = link?.alone ? link.id : null;
  const linkBroken = brokenYoutubeLink(value.videoTitle);
  const styleUnknown = styles.profilesLoading && !noStyle;
  const blocked = busy || waiting || styleUnknown || !hasTitle || Boolean(videoId) || linkBroken || brief.wordsMissing;

  const create = async () => {
    if (creating.current || blocked || short || start.message) return;
    creating.current = true;
    setBusy(true);
    setError(null);
    try {
      if (credits === null) throw new Error(text.priceUnavailable);
      const request = { name: value.videoTitle.trim().slice(0, 200), briefInput: withStudioLanguage(value), generation: { conceptCount: count, quality: 'high' as const, expectedCredits: credits } };
      const result = await thumbnailStudioApi.createGeneration(request, studioCreationKey(account, request));
      followGeneration(account, result.projectId, result.operationId);
      invalidateStudioProjectLists(client, account);
      notifyStudioUsageChanged();
      if (!mounted.current) return;
      clearStudioCreateDraft(account);
      clearStudioCreationKey(account);
      navigate(`/ai-thumbnails/projects/${result.projectId}`);
    } catch (failure) {
      if (mounted.current) setError(studioError(failure));
      void client.invalidateQueries({ queryKey: ['thumbnail-studio', 'capabilities'] });
    } finally {
      creating.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  /** Opens a project on what these thumbnails start from. Nothing is paid, and nothing is made when its file is refused. */
  const open = async (written: string, source: () => Promise<Start>) => {
    if (creating.current || busy || waiting) return;
    creating.current = true;
    setBusy(true);
    setError(null);
    try {
      const { input, search, entry } = await source();
      const project = await thumbnailStudioApi.createProject({ ...input, name: written.slice(0, 200) || briefText.untitled, briefInput: withStudioLanguage({ ...value, videoTitle: written }) });
      invalidateStudioProjectLists(client, account);
      if (!mounted.current) return;
      clearStudioCreateDraft(account);
      navigate(`/ai-thumbnails/projects/${project.id}${search}`, { state: { studioEntry: { conceptCount: count, ...entry } } });
    } catch (failure) {
      if (mounted.current) setError(studioError(failure));
      void client.invalidateQueries({ queryKey: ['thumbnail-studio', 'capabilities'] });
    } finally {
      creating.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  /** Reads a video. A pasted address is the source, not the title. */
  const startFromVideo = (id = reviewedVideo) =>
    open(id && link ? link.words : value.videoTitle.trim(), async () => ({ search: `?source=youtube${id ? `&video=${id}` : ''}` }));
  const startFromFile = (source: 'script' | 'image', file: File) => {
    const written = value.videoTitle.trim();
    return open(written, async () => {
      const { id } = await uploadMaterial(file, source === 'script' ? 'script' : 'source_image');
      if (source === 'script') return { input: { sourceContext: { scriptAssetId: id } }, search: '?source=script', entry: { read: { scriptAssetId: id } } };
      const input = { importedAssetId: id, sourceContext: { imageAssetId: id } };
      // With a title, the image is ready to edit. Without one, the image is read to suggest it.
      return written ? { input, search: '?tab=edit' } : { input, search: '?source=image', entry: { read: { imageAssetId: id } } };
    });
  };

  /** The ideas are written in the project, free. Only the chosen ones are paid for. */
  const seeIdeas = () => open(value.videoTitle.trim(), async () => ({ search: '?view=ideas', entry: { ideas: true } }));

  const problem = error ?? references.error;
  const above = (
    <>
      {audit && <AuditNotice audit={audit} onUse={attach} using={attaching} disabled={busy || references.busy} full={value.subjectAssetIds.length >= MAX_PHOTOS} failed={attachFailed} />}
      {reviewedVideo && (
        <Button className="self-start" disabled={busy || waiting} onClick={() => void startFromVideo(reviewedVideo)}>
          <YouTubeLogo label="" className="h-auto" />{text.reviewedVideo}
        </Button>
      )}
      {offeredStyle && (
        <Notice
          title={text.styleOffer}
          action={<>
            <Button size="sm" variant="ghost" onClick={() => setOfferedStyle(undefined)}>{text.styleKeep}</Button>
            <Button size="sm" disabled={busy || references.busy} onClick={() => { brief.override({ styleAssetId: offeredStyle }); setOfferedStyle(undefined); }}>{text.styleUse}</Button>
          </>}
        />
      )}
    </>
  );

  const compose = (
    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
      <ButtonLink to="/ai-thumbnails/projects/compose"><Layers aria-hidden="true" />{text.compose}<Price credits={0} sayFree /></ButtonLink>
      <SavedTemplatesMenu />
    </div>
  );

  return (
    <AIThumbnailsLayout usageAccess={usage} isLoadingQuota={access.isLoadingQuota}>
      <CreateFrame above={above} below={compose} onUseTemplate={template.fill}>
        <StudioCreditsScope availableCredits={available} noticeClassName="order-last">
          <div ref={template.box}>
            <Composer
              brief={brief}
              tools={{ references, ...styles, onVideo: (id) => void startFromVideo(id), onFile: (source, file) => void startFromFile(source, file), onProfile: (profile) => { setNoStyle(!profile); brief.patch({ profile }); } }}
              disabled={busy}
              openTray={template.openTray}
              onSubmit={() => void (videoId ? startFromVideo(videoId) : create())}
              onClear={empty ? undefined : clear}
              action={videoId ? (
                <Button type="submit" variant="primary" loading={busy} disabled={waiting}>{briefText.readVideo}<ArrowRight aria-hidden="true" /></Button>
              ) : (<>
                {value.conceptMode !== 'variations' && (
                  // It shows on arrival, before a title: it is the first step. On a phone the priced
                  // button is right under it: the tip goes above, not over the price.
                  <Tip id="ideas" when={!start.message} settle={value.videoTitle} side={phone ? 'top' : 'bottom'} untilUsed className="flex">
                    <Button className="flex-1" disabled={blocked || Boolean(start.message)} onClick={() => void seeIdeas()}>{ideasText.see}<Price credits={0} sayFree /></Button>
                  </Tip>
                )}
                <StudioPaidAction
                  type="submit"
                  className="contents"
                  buttonClassName="flex-1 rounded-r-none"
                  label={text.create(count)}
                  credits={credits}
                  onRun={() => void create()}
                  disabled={blocked}
                  working={busy || waiting}
                  workingLabel={busy ? text.starting : text.preparing}
                  availableCredits={available}
                  unavailable={start.message}
                  after={<CreateOptions count={count} onCount={setCount} mode={value.conceptMode} onMode={(conceptMode) => brief.patch({ conceptMode })} disabled={busy} muted={blocked || short || Boolean(start.message)} />}
                />
              </>)}
            />
          </div>
          {linkBroken && <p role="status" className="text-ui-sm text-st-warning-fg">{briefText.linkIncomplete}</p>}
          {hasTitle && brief.wordsMissing && <p role="status" className="text-ui-sm text-st-warning-fg">{briefText.wordsMissing}</p>}
          {problem && <p role="alert" className="text-ui-sm text-st-danger-fg"><StudioErrorText error={problem} />{error && <> {text.stillHere}</>}</p>}
          {references.previewFailed && <p role="status" className="text-ui-sm text-st-fg-2">{briefText.previewFailed}</p>}
          {unsaved && <p role="alert" className="text-ui-sm text-st-warning-fg">{text.storage}</p>}
        </StudioCreditsScope>
      </CreateFrame>
    </AIThumbnailsLayout>
  );
}
