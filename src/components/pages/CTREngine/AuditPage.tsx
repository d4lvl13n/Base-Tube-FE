import React, { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { AuditDetails } from '../../../studio/audit/AuditDetails';
import { AuditFields } from '../../../studio/audit/AuditFields';
import { AuditFrame } from '../../../studio/audit/AuditFrame';
import { AuditMedia } from '../../../studio/audit/AuditMedia';
import { AuditProblem } from '../../../studio/audit/AuditProblem';
import { AuditTabs } from '../../../studio/audit/AuditTabs';
import { AuditVerdict, VerdictSkeleton } from '../../../studio/audit/AuditVerdict';
import { SourceDrop, SourceWell } from '../../../studio/audit/SourceWell';
import { useAuditForm } from '../../../studio/audit/useAuditForm';
import { useResultAddress } from '../../../studio/audit/useResultAddress';
import { audit as copy } from '../../../studio/copy/audit';
import { Button, Page } from '../../../studio/ui';

/** Is my thumbnail good, and what do I fix? The thumbnail keeps its place while the answer takes the form's. */
const AuditPage: React.FC = () => <AccountAudit key={useStudioAccount()} />;

const AccountAudit: React.FC = () => {
  const [params] = useSearchParams();
  const engine = useCTREngine();
  const { auditResult: result, auditContext, youtubeMetadata, usageAccess, clearAuditResult } = engine;
  // "Audit this thumbnail" in the gallery opens the form on that image.
  const form = useAuditForm(engine, params.get('url') ?? undefined);
  const { askedFor, clearAddress } = useResultAddress(result ? engine.auditId : null, clearAuditResult);
  const [large, setLarge] = useState(false);
  const { source } = form;
  const blocked = usageAccess?.mode === 'quota' && usageAccess.quota.audit.remaining === 0;

  // An address kept from before: past audits open in the history.
  if (askedFor) return <Navigate to={`/ai-thumbnails/history?audit=${encodeURIComponent(askedFor)}`} replace />;

  const image = engine.auditThumbnailUrl || youtubeMetadata?.thumbnailUrl;
  const title = auditContext?.title || youtubeMetadata?.title || '';
  const asking = !result && !form.working;
  const startOver = () => { clearAuditResult(); form.reset(); setLarge(false); clearAddress(); };

  return (
    <Page>
      <AuditTabs actions={result && <Button onClick={startOver}>{copy.result.newAudit}</Button>} />
      <p role="status" className="sr-only">{form.working ? copy.form.working : ''}</p>
      <AuditFrame
        large={Boolean(result) && large}
        media={(
          <SourceDrop active={asking} onFile={form.takeFile} onLink={form.takeLink}>
            {source ? (
              <AuditMedia
                src={form.preview}
                alt={copy.result.image}
                onRemove={asking ? form.removeSource : undefined}
                onBroken={form.refuseBroken}
                original={result ? image : undefined}
                large={large}
                onLarge={result ? setLarge : undefined}
              />
            ) : (
              <SourceWell chooser={form.chooser} error={form.sourceError} onFile={form.takeFile} onLink={form.takeLink} onEdit={form.clearSourceError} />
            )}
            {result && title && <p className="break-words px-2 pb-1 pt-3 text-title font-semibold text-st-fg">{title}</p>}
          </SourceDrop>
        )}
      >
        {result ? (
          <AuditVerdict audit={result} arriving subject={{ title, category: auditContext?.niche, image, videoId: youtubeMetadata?.videoId }} />
        ) : form.working ? (
          <VerdictSkeleton label={copy.form.working} />
        ) : (
          <AuditFields form={form} access={usageAccess} refused={engine.errorCode === 'INSUFFICIENT_CREDITS'} blocked={blocked}>
            <AuditProblem error={engine.error} code={engine.errorCode} detail={engine.errorDetail} isAnonymous={engine.isAnonymous} blocked={blocked} />
          </AuditFields>
        )}
      </AuditFrame>
      {result && <div className="mt-10 px-3"><AuditDetails audit={result} /></div>}
    </Page>
  );
};

export default AuditPage;
