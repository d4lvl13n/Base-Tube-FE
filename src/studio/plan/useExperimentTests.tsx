import React, { useState } from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { TestForm } from './TestForm';
import { testState } from './trackingForm';

export interface ExperimentTests {
  /** What happened with the test of a thumbnail, in a few words; undefined before the first save. */
  stateOf: (experimentId: string) => string | undefined;
  /** The line of states and its form; null when this audit has no tests to follow. */
  formOf: (experimentId: string) => React.ReactElement | null;
}

/** The tests of an audit, to show next to the thumbnail each one is about. Only an audit with private numbers has them. */
export function useExperimentTests(audit: ChannelPackagingAuditV2): ExperimentTests {
  const [tracking, setTracking] = useState(audit.experimentTracking || []);
  const auditId = audit.connectedAnalysis ? audit.id : undefined;
  const savedOf = (experimentId: string) => tracking.find((row) => row.experimentId === experimentId);
  return {
    stateOf: (experimentId) => (auditId ? testState(savedOf(experimentId)) : undefined),
    formOf: (experimentId) => (auditId
      ? <TestForm key={`${auditId}-${experimentId}`} auditId={auditId} experimentId={experimentId} saved={savedOf(experimentId)} onSaved={setTracking} />
      : null),
  };
}
