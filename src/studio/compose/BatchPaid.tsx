import React from 'react';
import { StudioPaidAction } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import type { Batch } from './useBatch';

type Props = Omit<React.ComponentProps<typeof StudioPaidAction>, 'actionKey' | 'availableCredits' | 'unavailable' | 'state' | 'working' | 'onConfirm'> & { batch: Batch; action: string };

/** A button that starts work, at its price. Its refusal shows beside it and nowhere else. */
export const BatchPaid = ({ batch, action, ...props }: Props) => (
  <StudioPaidAction
    {...props}
    actionKey={action}
    availableCredits={batch.available}
    unavailable={batch.blocked}
    state={batch.operation.actions[action]}
    working={batch.operation.working === action}
    onConfirm={() => void batch.operation.confirm(action)}
  />
);
