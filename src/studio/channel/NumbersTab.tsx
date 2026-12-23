import React from 'react';
import { AnalyticsSourceCTAs } from '../../components/pages/CTREngine/components/AnalyticsSourceCTAs';
import { ChannelAuditConnectBanner } from '../../components/pages/CTREngine/components/ChannelAuditConnectBanner';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { PlanNumbers } from '../plan';
import { ConnectedOpportunities } from './ConnectedOpportunities';
import { readSource } from './reportParts';

/** What the numbers say, and how to add the private ones when they are missing. */
export function NumbersTab({ audit, onImport }: { audit: ChannelPackagingAuditV2; onImport: () => void }) {
  const { mismatched, expired, askConnect, askSource } = readSource(audit);
  return (
    <div className="flex flex-col gap-12">
      <ConnectedOpportunities audit={audit} />
      <PlanNumbers audit={audit} />
      {mismatched && <ChannelAuditConnectBanner connectionStatus="mismatched" />}
      {askConnect && <ChannelAuditConnectBanner connectionStatus={audit.connectionStatus} />}
      {askSource && <AnalyticsSourceCTAs onUpload={onImport} variant={expired ? 'reauth' : 'no_analytics'} />}
    </div>
  );
}
