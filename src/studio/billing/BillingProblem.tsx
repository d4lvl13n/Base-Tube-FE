import React from 'react';
import { TechnicalErrorDetail } from '../../components/common/TechnicalErrorDetail';
import { Notice } from '../ui';

/** A payment step that did not work, in the server's words when it has some. */
export function BillingProblem({ problem, className }: { problem: { message: string; technical: string | null }; className?: string }) {
  return (
    <Notice tone="danger" className={className}>
      {problem.message}
      <TechnicalErrorDetail detail={problem.technical} className="text-st-fg-3" />
    </Notice>
  );
}
