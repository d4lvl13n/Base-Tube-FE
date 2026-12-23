import React from 'react';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import { studioFailureText } from '../../utils/studioLabels';
import { common } from '../copy/common';
import { batch as text } from '../copy/compose';
import { project as projectText } from '../copy/project';
import { canRevise } from '../project/revision';
import { Button, ButtonLink, Notice } from '../ui';
import { type Failure, failuresOf } from './batch';
import { BatchPaid } from './BatchPaid';
import type { Batch } from './useBatch';

/** What was not made for a video: why, and the ways on. */
export function BatchFailures({ batch, projectId }: { batch: Batch; projectId: string }) {
  const failures = failuresOf(projectId, batch.operation.operations, batch.operation.retryLinks);
  return <>{failures.map((failure) => <FailureNotice key={failure.key} batch={batch} projectId={projectId} failure={failure} />)}</>;
}

function FailureNotice({ batch, projectId, failure: { items, retries, operation } }: { batch: Batch; projectId: string; failure: Failure }) {
  const [first] = items;
  return (
    <Notice tone="danger" className="mt-4" title={first.action === 'generate' ? text.notCreated(items.length) : projectText.failed[first.action]}>
      {/* One that did cost something speaks for the group: never say it was free when it was not. */}
      <p>{studioFailureText(items.find((item) => item.actualCredits > 0) ?? first)}</p>
      <div className="flex flex-wrap items-center gap-2 pt-1.5">
        {retries.map((item) => (
          <BatchPaid
            key={item.id}
            batch={batch}
            action={batch.retry.key(item)}
            label={retries.length > 1 ? text.retryOne((item.input.conceptIndex ?? items.indexOf(item)) + 1) : common.retry}
            credits={batch.retry.credits(item)}
            secondary
            buttonClassName="h-8 px-2.5 text-ui-sm"
            disabled={batch.busy}
            onRun={() => void batch.retry.run(item)}
          />
        ))}
        {items.some(canRevise) && <ButtonLink size="sm" to={`/ai-thumbnails/projects/${projectId}`}>{text.review}</ButtonLink>}
        {isStudioTerminal(operation.state) && <Button size="sm" variant="ghost" onClick={() => batch.operation.forget(operation.id)}>{projectText.dismiss}</Button>}
      </div>
    </Notice>
  );
}
