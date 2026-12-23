import { useState } from 'react';
import ctrApi from '../../api/ctr';

/** The report as one file that opens without a connection. */
export function useExportReport(auditId?: number) {
  const [exporting, setExporting] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    if (!auditId || exporting) return;
    setExporting(true);
    setFailed(false);
    try {
      const url = URL.createObjectURL(await ctrApi.exportChannelAudit(auditId));
      const link = document.createElement('a');
      link.href = url;
      link.download = `basetube-channel-audit-${auditId}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setFailed(true);
    } finally {
      setExporting(false);
    }
  };
  return { run, exporting, failed };
}
