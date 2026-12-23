import { useState } from 'react';
import ctrApi from '../../api/ctr';
import type { AuditExperimentTracking, AuditTestResult, AuditTestStatus, AuditTestUpdate } from '../../types/connectedChannelAudit';
import { plan as copy } from '../copy/plan';
import { formatDay } from './format';

export interface TestFields {
  status: AuditTestStatus;
  result: AuditTestResult;
  winner: string;
  startDate: string;
  endDate: string;
  note: string;
}

const fieldsOf = (saved?: AuditExperimentTracking): TestFields => ({
  status: saved?.status || 'prepared',
  result: saved?.result || 'inconclusive',
  winner: saved?.winner || '',
  startDate: saved?.startDate || '',
  endDate: saved?.endDate || '',
  note: saved?.note || '',
});

/** Only what belongs to the state is sent: a result exists once the test is done. */
export const updateOf = ({ status, result, winner, startDate, endDate, note }: TestFields): AuditTestUpdate => ({
  status,
  ...(startDate ? { startDate } : {}),
  ...(note ? { note } : {}),
  ...(status === 'completed' ? { result, endDate, ...(result === 'winner' ? { winner } : {}) } : {}),
});

/** What happened, in a few words, for the line of the test. Nothing before the first save. */
export function testState(saved?: Pick<AuditTestUpdate, 'status' | 'result' | 'winner' | 'startDate'>): string | undefined {
  const words = copy.tracking.state;
  switch (saved?.status) {
    case 'prepared': return words.prepared;
    case 'running': return saved.startDate ? words.runningSince(formatDay(saved.startDate)) : words.running;
    case 'cancelled': return words.cancelled;
    case 'completed':
      if (saved.result === 'winner') return saved.winner ? words.winnerIs(saved.winner) : words.winner;
      return words[saved.result ?? 'inconclusive'] as string;
    default: return undefined;
  }
}

/** One test and its save. "Saved" shows only once the server answered, and goes with the next change. */
export function useTestForm(auditId: number, experimentId: string, saved: AuditExperimentTracking | undefined, onSaved: (rows: AuditExperimentTracking[]) => void) {
  const [fields, setFields] = useState(() => fieldsOf(saved));
  const [phase, setPhase] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const set = (change: Partial<TestFields>) => {
    setFields((was) => ({ ...was, ...change }));
    setPhase('idle');
  };
  const save = async () => {
    setPhase('saving');
    try {
      onSaved(await ctrApi.updateAuditExperiment(auditId, experimentId, updateOf(fields)));
      setPhase('saved');
    } catch {
      setPhase('failed');
    }
  };
  return { fields, set, save, phase };
}
