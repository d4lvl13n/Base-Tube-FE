import { followGeneration } from '../../../utils/studioGeneration';
import { withStudioLanguage } from '../../../utils/studioLanguage';
import { auditReference } from '../../../utils/studioAudit';
import { AuditSource } from './components/AuditSource';
import { studioCreationKey, clearStudioCreationKey } from '../../../utils/studioCreation';
import { notifyStudioUsageChanged } from '../../../hooks/useStudioBalance';
import { useStudioBarBounds } from '../../../hooks/useStudioBarBounds';
import { ConceptModeSelect } from "./components/studio/ConceptModeSelect";
import { StudioSelect } from "./components/studio/StudioSelect";
import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import AIThumbnailsLayout from "./AIThumbnailsLayout";
import type useCTREngine from "../../../hooks/useCTREngine";
import { useStudioAccount } from "../../../hooks/useStudioAccount";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateStudioProjectLists } from "../../../hooks/useStudioProject";
import { thumbnailStudioApi, studioError } from "../../../api/thumbnailStudio";
import { emptyStudioBrief, StudioProfile } from "../../../types/thumbnailStudio";
import { BriefReview } from "./components/studio/BriefReview";
import { ArrowRight, Sparkles } from "lucide-react";
import {
  clearStudioCreateDraft,
  clearStudioDraft,
  isEmptyStudioCreateDraft,
  loadStudioCreateDraft,
  loadStudioDraft,
  saveStudioCreateDraft,
  StudioCreateDraft,
} from "../../../utils/studioDraft";
import { studioBriefFromDraft, StudioEntrySource, studioVideoId } from "../../../utils/studioEntry";
import { useStudioCapabilities, useStudioStartAvailability } from "../../../hooks/useStudioCapabilities";
import { studioItemCredits } from "../../../utils/studioPricing";
import { StudioCreditsScope, StudioPaidAction } from "./components/studio/StudioPaidAction";
import { StudioErrorText } from "./components/studio/StudioErrorDetail";
import type { StudioErrorInfo } from "../../../api/studioErrors";
import {
  studioButton,
  studioField,
  studioSecondary,
} from "./components/studio/StudioControls";

export default function StudioCreatePage({
  access,
}: {
  access: ReturnType<typeof useCTREngine>;
}) {
  const account = useStudioAccount();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const client = useQueryClient();
  // The brief written before creating an account (VisitorCreatePage, or "Create a
  // new thumbnail for this video" on a visitor's audit) fills this form. It becomes
  // this account's create draft; nothing is saved as a project or started until
  // the creator clicks Generate.
  const [visitorDraft] = useState(() => loadStudioDraft(params.get("draft")));
  const [kept] = useState<StudioCreateDraft | null>(() => visitorDraft && (params.has("draft") || !params.has("prompt"))
    ? { audit: visitorDraft.draft.audit, brief: studioBriefFromDraft(visitorDraft.draft), count: visitorDraft.draft.count, quality: visitorDraft.draft.quality === "high" ? "high" : "standard" }
    : params.has("prompt")
      ? { brief: { ...emptyStudioBrief(), videoTitle: params.get("prompt")!.slice(0, 500) }, count: 2, quality: "high" }
      : loadStudioCreateDraft(account));
  const [audit, setAudit] = useState(kept?.audit);
  const reviewedVideo = audit?.videoId || studioVideoId(params.get("video"));
  const [storageError, setStorageError] = useState(false);
  // A downloaded version supplies one owned reference, never its title, people or instructions.
  const reuse = location.state?.studioStyle;
  const styleAssetId = reuse?.account === account && typeof reuse.assetId === "string" ? reuse.assetId : undefined;
  const [offeredStyle, setOfferedStyle] = useState(kept ? styleAssetId : undefined);
  const [brief, setBrief] = useState(() => {
    if (kept) return kept.brief;
    const initial = emptyStudioBrief();
    if (styleAssetId) initial.overrides.styleAssetId = styleAssetId;
    return initial;
  });
  useEffect(() => {
    if (reuse) {
      const state = { ...location.state };
      delete state.studioStyle;
      navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state });
    }
  }, [reuse, location, navigate]);
  const [count, setCount] = useState(kept?.count || 2);
  const [quality, setQuality] = useState<"standard" | "high">(kept?.quality || "high");
  // An unsaved brief survives a reload in this tab until its project is created.
  useEffect(() => {
    const draft = { brief, count, quality, audit };
    if (isEmptyStudioCreateDraft(draft)) clearStudioCreateDraft(account);
    else if (!saveStudioCreateDraft(account, draft)) {
      setStorageError(true);
      return;
    }
    setStorageError(false);
    if (visitorDraft) clearStudioDraft(visitorDraft.id);
  }, [account, brief, count, quality, audit, visitorDraft]);
  // Consume the link once, after persisting the brief. A reload then restores edits.
  useEffect(() => {
    if (!params.has("prompt") && !params.has("site_ref")) return;
    const next = new URLSearchParams(params);
    next.delete("prompt");
    next.delete("site_ref");
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: location.state });
  }, [params, navigate, location]);
  const discardDraft = () => {
    clearStudioCreateDraft(account);
    setAudit(undefined);
    setOfferedStyle(undefined);
    if (params.has("video") || params.has("draft")) navigate(location.pathname, { replace: true });
    setBrief(emptyStudioBrief());
    setCount(2);
    setQuality("high");
  };
  const [referencesBusy, setReferencesBusy] = useState(false);
  const [profiles, setProfiles] = useState<StudioProfile[]>([]);
  const [profileError, setProfileError] = useState<StudioErrorInfo | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const creating = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const flow = useRef<HTMLDivElement>(null);
  const barBounds = useStudioBarBounds(flow);
  useEffect(() => {
    let active = true;
    setProfileLoading(true);
    void thumbnailStudioApi.profiles().then(result => { if (active) setProfiles(result.items); })
      .catch(failure => { if (active) setProfileError(studioError(failure)); })
      .finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<StudioErrorInfo | null>(null);
  const [attaching, setAttaching] = useState(false);
  const [attachmentError, setAttachmentError] = useState(false);
  const attach = async (src: string) => {
    if (busy || attaching || referencesBusy || brief.subjectAssetIds.length >= 4) return;
    setAttaching(true);
    setAttachmentError(false);
    try {
      const file = await auditReference(src);
      if (!mounted.current) return;
      const asset = await thumbnailStudioApi.upload(file, "subject");
      if (!mounted.current) return;
      setBrief(current => ({ ...current, subjectAssetIds: [...current.subjectAssetIds, asset.id] }));
      setAudit(current => current && { ...current, image: undefined });
    } catch { setAttachmentError(true); }
    finally { setAttaching(false); }
  };
  const create = async (source: StudioEntrySource = "idea") => {
    if (creating.current || attaching || busy || referencesBusy || (source === "idea" && !brief.videoTitle.trim())) return;
    // Generate is refused before the click when it could not start (the button says why).
    if (source === "idea" && (generateBlocked || startAvailability.message)) return;
    creating.current = true; setBusy(true); setError(null);
    try {
      if (source === 'idea') {
        if (generationCredits === null) throw new Error('The price is unavailable. Please try again.');
        const request = { name: brief.videoTitle.trim().slice(0, 200), briefInput: withStudioLanguage(brief), generation: { conceptCount: count, quality, expectedCredits: generationCredits } };
        const result = await thumbnailStudioApi.createGeneration(request, studioCreationKey(account, request));
        followGeneration(account, result.projectId, result.operationId);
        invalidateStudioProjectLists(client, account);
        notifyStudioUsageChanged();
        if (!mounted.current) return;
        clearStudioCreateDraft(account);
        clearStudioCreationKey(account);
        navigate(`/ai-thumbnails/projects/${result.projectId}`);
        return;
      }
      const project = await thumbnailStudioApi.createProject({ name: brief.videoTitle.trim().slice(0, 200) || "Untitled video", briefInput: withStudioLanguage(brief) });
      invalidateStudioProjectLists(client, account);
      if (!mounted.current) return;
      clearStudioCreateDraft(account);
      // Sources save a draft and open their panel without starting paid work.
      navigate(`/ai-thumbnails/projects/${project.id}?source=${source}${source === "youtube" && reviewedVideo ? `&video=${reviewedVideo}` : ""}`, {
        state: { studioEntry: { conceptCount: count, quality } },
      });
    } catch (failure) {
      setError(studioError(failure));
      void client.invalidateQueries({ queryKey: ['thumbnail-studio', 'capabilities'] });
    }
    finally { creating.current = false; setBusy(false); }
  };
  // The price on the Generate button: the catalog from capabilities, else the balance read.
  const usage = access.usageAccess;
  const pricing = useStudioCapabilities().data?.pricing ?? (usage?.mode === "credits" ? usage.pricing : null);
  const unit = studioItemCredits(pricing, "generate");
  const generationCredits = unit === null ? null : unit * count;
  const startAvailability = useStudioStartAvailability();
  const available = usage?.mode === "credits" ? usage.creditInfo.available : undefined;
  const generateBlocked = generationCredits !== null && available !== undefined && available < generationCredits;
  const selectedProfile = profiles.find(profile => profile.id === brief.profile?.id) || null;
  // "Use my exact words" with no words cannot start: the server refuses it.
  const missingWords = brief.overrides.text?.mode === "exact" && !brief.overrides.text.value.trim();
  const blocked = attaching || busy || referencesBusy || !brief.videoTitle.trim() || missingWords;
  return <AIThumbnailsLayout usageAccess={access.usageAccess} isLoadingQuota={access.isLoadingQuota}>
    <div ref={flow} className="thumbnail-flow studio-wide mx-auto w-full pb-8 text-white">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5">
        <div><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#fa7517]">AI Thumbnail Studio</p><p className="mt-1 text-sm text-zinc-400">Your next video, made unmissable.</p></div>
        <Link to="/ai-thumbnails/projects/compose" className={studioSecondary}>Compose with images · 0 credits</Link>
        <nav aria-label="Thumbnail creation progress" className="flex items-center gap-4 text-sm"><span aria-current="step" className="text-orange-400">1. Brief</span><ArrowRight className="h-3 w-3 text-zinc-600" /><span className="text-zinc-500">2. Choose</span><ArrowRight className="h-3 w-3 text-zinc-600" /><span className="text-zinc-500">3. Refine</span></nav>
      </header>
      {audit && <AuditSource audit={audit} onAttach={attach} disabled={busy || referencesBusy || attaching || brief.subjectAssetIds.length >= 4} />}
      {audit?.image && brief.subjectAssetIds.length >= 4 && <p role="status">Remove a subject photo first. You can use up to four.</p>}
      {audit && attachmentError && <p role="alert">Couldn’t attach this image. Upload the original file under subject photos.</p>}
      {storageError && <p role="alert">Browser storage is full or disabled. Your latest changes may be lost if you leave this page.</p>}
      {offeredStyle && <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-zinc-200">
        You already have a draft. Use the downloaded style here?
        <button type="button" className={studioSecondary} disabled={busy || referencesBusy} onClick={() => {
          setBrief(current => ({ ...current, overrides: { ...current.overrides, styleAssetId: offeredStyle } }));
          setOfferedStyle(undefined);
        }}>Use downloaded style</button>
        <button type="button" className={studioSecondary} onClick={() => setOfferedStyle(undefined)}>Keep current style</button>
      </div>}
      <form aria-label="Thumbnail brief" onSubmit={event => { event.preventDefault(); void create(); }}>
        <BriefReview value={brief} profile={selectedProfile} onChange={setBrief} onBlur={() => undefined} disabled={busy || attaching} onBusyChange={setReferencesBusy} onDiscard={discardDraft}
          profileControl={<div>
            <label className="block text-sm text-zinc-300">Channel profile<StudioSelect aria-label="Channel profile" className={studioField} value={brief.profile?.id || ""} disabled={profileLoading} onChange={event => { const profile = profiles.find(item => item.id === event.target.value); setBrief(current => ({ ...current, profile: profile ? { id: profile.id, version: profile.version } : null })); }}><option value="">No channel profile</option>{profiles.map(profile => <option key={profile.id} value={profile.id} disabled={profile.readOnly}>{profile.name}{profile.isDefault ? " (default)" : ""}{profile.readOnly ? " (read-only)" : ""}</option>)}</StudioSelect></label>
            {profileError && <p role="alert" className="text-sm text-amber-200">Profiles could not be loaded: <StudioErrorText error={profileError} /></p>}
          </div>}
          options={<><label className="block text-sm text-zinc-300">Quality<StudioSelect aria-label="Quality" className={studioField} value={quality} onChange={event => setQuality(event.target.value as typeof quality)}><option value="standard">Standard</option><option value="high">High</option></StudioSelect></label>
          </>}
          aside={<details className="thumbnail-disclosure" open={Boolean(reviewedVideo)}><summary>Add a video, script or existing image <span className="text-zinc-500">Optional</span></summary>{reviewedVideo && <p className="mt-3 text-sm text-zinc-300">The video you reviewed is ready: “Use the reviewed video” reads its public information and current thumbnail. You review the proposal before it changes your brief.</p>}<div className="mt-3 flex flex-wrap gap-2">{([{ source: "youtube", label: reviewedVideo ? "Use the reviewed video" : "Add a YouTube link" }, { source: "script", label: "Add a script" }, { source: "image", label: "Use an existing image" }] as const).map(option => <button key={option.source} type="button" className={studioSecondary} disabled={busy || referencesBusy} onClick={() => void create(option.source)}>{option.label}</button>)}</div></details>}
        />
        {error && <p role="alert" className="mt-5 text-sm text-red-300"><StudioErrorText error={error} /> Your instructions are still here.</p>}
        <div className="thumbnail-generate-bar" style={barBounds}>
         <StudioCreditsScope availableCredits={available} noticeClassName="basis-full">
          <div className="flex items-center gap-2 text-sm text-zinc-300"><span>Concepts</span><div className="w-20"><StudioSelect aria-label="Number of concepts" value={count} disabled={busy} onChange={event => setCount(Number(event.target.value))}>{[1, 2, 3].map(number => <option key={number} value={number}>{number}</option>)}</StudioSelect></div></div>
          {count > 1 && <ConceptModeSelect value={brief.conceptMode} disabled={busy} onChange={conceptMode => setBrief(current => ({ ...current, conceptMode }))} />}
          <StudioPaidAction
            type="submit"
            className="contents"
            buttonClassName={`${studioButton} inline-flex min-h-[48px] items-center gap-2 px-6 py-3`}
            icon={<Sparkles className="h-4 w-4" />}
            label={`Generate ${count} concept${count === 1 ? "" : "s"}`}
            credits={generationCredits}
            onRun={() => void create()}
            disabled={blocked}
            working={busy || referencesBusy || attaching}
            workingLabel={busy ? "Saving and starting…" : "Preparing your references…"}
            availableCredits={available}
            unavailable={startAvailability.message}
          />
          {missingWords && brief.videoTitle.trim() && <p className="basis-full text-xs text-amber-200">Write the words for your thumbnail, or choose “Suggest a short headline”.</p>}
          <p className="basis-full text-xs text-zinc-400">One click saves your brief as a project and starts the generation there.</p>
         </StudioCreditsScope>
        </div>
      </form>
      <Link to="/ai-thumbnails/projects" className={`${studioSecondary} mt-6 inline-block`}>Open saved projects</Link>
    </div>
  </AIThumbnailsLayout>;
}
