import React from 'react';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import type { StudioArtifact } from '../../types/thumbnailStudio';
import { project as text } from '../copy/project';
import { ChannelStyles } from '../settings/ChannelStyles';
import { Button, Notice, Sheet } from '../ui';
import { Paid } from './parts';
import { useWorkspace } from './useWorkspace';

/** The channel styles beside the project: use one here, change one, or make one from a thumbnail. */
export function StylesSheet() {
  const { stylesOpen, closeStyles, acceptedStyle, applyStyle, draft } = useWorkspace();
  return (
    <Sheet open={stylesOpen} onOpenChange={(open) => { if (!open) closeStyles(); }} title={text.styles}>
      <ChannelStyles
        appliedId={draft.profile?.id ?? null}
        acceptedStyle={acceptedStyle}
        onApply={async (profile) => { await applyStyle(profile); }}
        describeAction={(assetId) => <SuggestStyle assetId={assetId} />}
      />
    </Sheet>
  );
}

const isStyle = (artifact: StudioArtifact | null): artifact is Extract<StudioArtifact, { kind: 'style_proposal' }> => artifact?.kind === 'style_proposal';

/** Free: the colors and the lettering read from a look. */
function SuggestStyle({ assetId }: { assetId: string }) {
  const { work, openStyles } = useWorkspace();
  const own = work.operation.operations.filter((operation) => operation.items.some((item) => item.action === 'describe_style' && item.input.styleAssetId === assetId));
  const running = own.some((operation) => !isStudioTerminal(operation.state));
  const done = own.flatMap((operation) => operation.items.flatMap(({ artifact }) => (isStyle(artifact) ? [{ id: operation.id, artifact }] : [])))[0];
  if (done) {
    return (
      <Notice title={text.suggestion.ready.describe_style} action={<Button size="sm" onClick={() => { openStyles({ style: done.artifact.settings.style }); work.operation.forget(done.id); }}>{text.suggestion.useStyle}</Button>}>
        {done.artifact.explanation}
      </Notice>
    );
  }
  const action = `describe_style:${assetId}`;
  return <Paid secondary action={action} label={text.suggestion.fromLook} credits={0} running={running ? text.running.describe_style : null} onRun={() => void work.assist(action, 'describe_style', { styleAssetId: assetId })} />;
}
