import React, { useState } from 'react';
import { ImportFlow } from '../../../../../studio/plan/import/ImportFlow';
import type { AnalyticsImportResult } from '../../../../../types/ctr';

interface AnalyticsImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** After the numbers are saved and the creator asks to run the audit again. */
  onImported: (result: AnalyticsImportResult) => void;
}

/**
 * Every opening starts a new import: the page keeps this mounted, and a file, a date or a
 * number format left from the last time must never come back. An answer that arrives after
 * closing belongs to the import before and is dropped with it.
 */
export const AnalyticsImportModal: React.FC<AnalyticsImportModalProps> = ({ isOpen, onClose, onImported }) => {
  const [session, setSession] = useState({ open: isOpen, count: 0 });
  if (session.open !== isOpen) setSession({ open: isOpen, count: isOpen ? session.count + 1 : session.count });
  return <ImportFlow key={session.count} open={isOpen} onClose={onClose} onImported={onImported} />;
};

export default AnalyticsImportModal;
