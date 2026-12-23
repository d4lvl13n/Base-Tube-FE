import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AIThumbnailsLayout from './AIThumbnailsLayout';
import { catalogTrial, useSubscriptionPlans } from '../../../hooks/useSubscription';
import { useWelcomeOffer, visitorWelcomeLine } from '../../../hooks/useWelcomeOffer';
import { useBrief } from '../../../studio/brief/useBrief';
import { brief as briefText } from '../../../studio/copy/brief';
import { create as text } from '../../../studio/copy/create';
import { AuditNotice } from '../../../studio/create/AuditNotice';
import { Composer } from '../../../studio/create/Composer';
import { CreateFrame, useTemplateFill } from '../../../studio/create/CreateFrame';
import { CreateOptions } from '../../../studio/create/CreateAction';
import { brokenYoutubeLink } from '../../../studio/create/youtube';
import { Button } from '../../../studio/ui';
import type { CTRUsageAccess } from '../../../types/ctr';
import { emptyStudioBrief, type StudioBriefInputV1 } from '../../../types/thumbnailStudio';
import type { StudioAuditSource } from '../../../utils/studioAudit';
import { clearStudioDraft, createStudioDraftId, loadStudioDraft, saveStudioDraft, SAVE_STUDIO_DRAFT_EVENT, type StudioDraft } from '../../../utils/studioDraft';
import { studioBriefFromDraft } from '../../../utils/studioEntry';
import { openEmailGate } from '../../../utils/studioFunnel';

const toDraft = (brief: StudioBriefInputV1, count: number, audit?: StudioAuditSource): StudioDraft => ({
  videoTitle: brief.videoTitle,
  creatorHook: brief.creatorHook,
  description: brief.summary,
  direction: brief.visualDirection,
  headline: brief.overrides.text?.value || '',
  textMode: brief.overrides.text?.mode || 'suggest',
  layout: brief.layout,
  format: brief.outputFormat === 'portrait' ? 'short' : 'landscape',
  language: brief.overrides.language || '',
  quality: 'high',
  count,
  audit,
  niche: audit?.niche || null,
  includeFace: false,
  savedStyleHasLogo: false,
  localFiles: [],
});
const isEmpty = (draft: StudioDraft) =>
  !(draft.audit || draft.language || draft.videoTitle || draft.creatorHook || draft.description || draft.direction || draft.headline
    || draft.format !== 'landscape' || draft.count !== 2 || draft.layout !== 'auto' || draft.textMode !== 'suggest');

/**
 * Create, for a visitor without an account (no image is made without one). The same box as the
 * signed-in page, without what needs an account; its one button opens the sign-up in place. The
 * text is kept in this tab and fills the signed-in page afterwards, where nothing starts unasked.
 */
export default function VisitorCreatePage({ usageAccess, isLoadingQuota }: { usageAccess: CTRUsageAccess | null; isLoadingQuota: boolean }) {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const offer = useWelcomeOffer();
  // Without the welcome gift, the line says what follows the sign-up: the free trial.
  const plans = useSubscriptionPlans(offer.credits === null);

  const [restored] = useState(() => (params.has('draft') || !params.has('prompt') ? loadStudioDraft(params.get('draft')) : null));
  const draftId = useRef(restored?.id || createStudioDraftId());
  const [value, setValue] = useState<StudioBriefInputV1>(() =>
    restored ? studioBriefFromDraft(restored.draft) : { ...emptyStudioBrief(), videoTitle: (params.get('prompt') || '').slice(0, 500) });
  const [audit, setAudit] = useState(restored?.draft.audit);
  const [count, setCount] = useState<number>(restored?.draft.count || 2);
  const brief = useBrief({ value, onChange: setValue });
  const template = useTemplateFill(brief);

  // A restored draft stays stored under its id until this page saves it again (an edit, the
  // sign-up, a sign-in link, leaving the page): a sign-in without a reload finds it.
  const draft = toDraft(value, count, audit);
  const snapshot = useRef(draft);
  snapshot.current = draft;
  const persist = useCallback(() => {
    if (isEmpty(snapshot.current)) clearStudioDraft(draftId.current);
    else saveStudioDraft(draftId.current, snapshot.current);
  }, []);
  // The link's idea joins this tab's draft before a sign-in can replace the page. Keeping only
  // the draft's id prevents an old idea from overwriting what the visitor wrote since.
  useEffect(() => {
    if (!params.has('prompt') && !params.has('site_ref')) return;
    persist();
    const next = new URLSearchParams(params);
    next.delete('prompt');
    next.delete('site_ref');
    if (loadStudioDraft(draftId.current)) next.set('draft', draftId.current);
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: location.state });
  }, [params, persist, navigate, location]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    persist();
  }, [value, count, audit, persist]);
  useEffect(() => {
    window.addEventListener(SAVE_STUDIO_DRAFT_EVENT, persist);
    window.addEventListener('pagehide', persist);
    return () => { window.removeEventListener(SAVE_STUDIO_DRAFT_EVENT, persist); window.removeEventListener('pagehide', persist); };
  }, [persist]);

  const clear = () => {
    clearStudioDraft(draftId.current);
    draftId.current = createStudioDraftId();
    setAudit(undefined);
    setCount(2);
    setValue(emptyStudioBrief());
    if (!params.has('draft')) return;
    const next = new URLSearchParams(params);
    next.delete('draft');
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace: true, state: location.state });
  };
  // The idea comes first: it is what the new account opens on.
  const linkBroken = brokenYoutubeLink(value.videoTitle);
  const blocked = !value.videoTitle.trim() || linkBroken || brief.wordsMissing;
  const createAccount = () => {
    if (blocked) return;
    persist();
    openEmailGate('generate');
  };

  return (
    <AIThumbnailsLayout usageAccess={usageAccess} isLoadingQuota={isLoadingQuota}>
      <CreateFrame
        above={audit && <AuditNotice audit={audit} />}
        onUseTemplate={template.fill}
        below={<>
          {linkBroken && <p role="status" className="text-ui-sm text-st-warning-fg">{briefText.linkIncomplete}</p>}
          {brief.wordsMissing && <p role="status" className="text-ui-sm text-st-warning-fg">{briefText.wordsMissing}</p>}
          <p className="text-center text-ui-sm text-st-fg-2">{visitorWelcomeLine(offer, catalogTrial(plans.data))}</p>
        </>}
      >
        <div ref={template.box}>
          <Composer
            brief={brief}
            openTray={template.openTray}
            onSubmit={createAccount}
            onClear={isEmpty(draft) ? undefined : clear}
            action={
              <div className="flex min-w-0 max-sm:w-full">
                <Button type="submit" variant="primary" disabled={blocked} className="rounded-r-none max-sm:flex-1">{text.account}</Button>
                <CreateOptions count={count} onCount={setCount} muted={blocked} />
              </div>
            }
          />
        </div>
      </CreateFrame>
    </AIThumbnailsLayout>
  );
}
