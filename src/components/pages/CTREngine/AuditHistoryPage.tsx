import React, { useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useCTREngine from '../../../hooks/useCTREngine';
import { AuditRows, AuditRowsSkeleton } from '../../../studio/audit/AuditRows';
import { AuditSheet } from '../../../studio/audit/AuditSheet';
import { AuditTabs } from '../../../studio/audit/AuditTabs';
import { useAuditHistory } from '../../../studio/audit/useAuditHistory';
import { audit as copy } from '../../../studio/copy/audit';
import { common } from '../../../studio/copy/common';
import { SignInGate } from '../../../studio/SignInGate';
import { Button, ButtonLink, EmptyState, LoadError, Page, Segmented, Select } from '../../../studio/ui';
import { useUrlState } from '../../../studio/useUrlState';

const KINDS = ['all', 'thumbnails', 'channels'] as const;
type Kind = (typeof KINDS)[number];

const AuditHistoryPage: React.FC = () => {
  const engine = useCTREngine();
  return <SignInGate access={engine} title={copy.history.signIn} waiting={<Page><AuditTabs /><Loading /></Page>}><PastAudits engine={engine} /></SignInGate>;
};

const Loading = () => <><span role="status" className="sr-only">{common.loading}</span><AuditRowsSkeleton /></>;

/** Every audit of the account, newest first. One opens beside the list. */
function PastAudits({ engine }: { engine: ReturnType<typeof useCTREngine> }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [kind, setKind] = useUrlState<Kind>('show', 'all', KINDS);
  const [category, setCategory] = useUrlState<string>('category', '');
  const history = useAuditHistory(engine);
  const { audits, waiting } = history;
  const opened = params.get('audit') ?? '';
  const openedHere = useRef(false);

  const categories = useMemo(() => Array.from(new Set([...(audits ?? []).map((row) => row.category), category].filter(Boolean))).sort(), [audits, category]);
  const bothKinds = Boolean((waiting || audits?.some((row) => row.kind === 'channel')) && audits?.some((row) => row.kind !== 'channel'));
  const shown = audits?.filter((row) => (kind === 'all' || (row.kind === 'channel') === (kind === 'channels')) && (!category || row.category === category)) ?? [];
  const pending = kind === 'thumbnails' || category ? null : waiting;
  const listed = Boolean(audits && (shown.length || pending));
  const item = engine.auditHistory.find((row) => String(row.id) === opened);

  const more = history.hasMore && kind !== 'channels' && !history.failed && <Button loading={history.loading} onClick={history.more}>{common.showMore}</Button>;

  const addressOf = (id: number) => {
    const next = new URLSearchParams(params);
    next.set('audit', String(id));
    return `?${next}`;
  };
  const close = () => {
    // Opened from the list: closing is going back, so Back never replays it.
    if (openedHere.current) { openedHere.current = false; navigate(-1); return; }
    setParams((current) => { const next = new URLSearchParams(current); next.delete('audit'); return next; }, { replace: true, preventScrollReset: true });
  };
  const { loadAuditById, clearError } = engine;
  const load = useCallback(async (id: number) => {
    const audit = await loadAuditById(id);
    // The panel says it itself; the list behind did not fail.
    if (!audit) clearError();
    return audit;
  }, [loadAuditById, clearError]);

  return (
    <Page>
      <AuditTabs />
      {!audits && <Loading />}
      {audits && audits.length > 0 && (bothKinds || categories.length > 1) && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {bothKinds && (
            <Segmented
              label={copy.history.show}
              value={kind}
              onChange={setKind}
              options={[{ value: 'all', label: copy.history.all }, { value: 'thumbnails', label: copy.history.thumbnails }, { value: 'channels', label: copy.history.channels }]}
            />
          )}
          {categories.length > 1 && (
            <div className="w-full sm:w-44">
              <Select aria-label={copy.history.category} value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">{copy.history.anyCategory}</option>
                {categories.map((name) => <option key={name} value={name}>{name}</option>)}
              </Select>
            </div>
          )}
        </div>
      )}
      {listed && <AuditRows audits={shown} waiting={pending} addressOf={addressOf} opened={opened} onOpen={() => { openedHere.current = true; }} />}
      {audits && history.failed && <LoadError className="mt-4" retrying={history.loading} onRetry={history.retry}>{copy.history.failed}</LoadError>}
      {audits && !audits.length && !waiting && !history.failed && (
        <EmptyState
          title={copy.history.empty}
          action={<><ButtonLink variant="solid" to="/ai-thumbnails/audit">{copy.history.auditThumbnail}</ButtonLink><ButtonLink to="/ai-thumbnails/channel-audit">{copy.history.auditChannel}</ButtonLink></>}
        />
      )}
      {audits && audits.length > 0 && !listed && (
        <EmptyState title={copy.history.noMatch} action={<><Button onClick={() => setParams({}, { replace: true })}>{copy.history.clearFilters}</Button>{more}</>} />
      )}
      {listed && more && <div className="mt-4">{more}</div>}
      <AuditSheet id={opened} image={audits ? item?.thumbnailUrl || item?.imagePreview || null : undefined} videoId={item?.youtubeVideoId} load={load} onClose={close} />
    </Page>
  );
}

export default AuditHistoryPage;
