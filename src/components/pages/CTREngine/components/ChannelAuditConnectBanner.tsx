import React from 'react';
import { plan as copy } from '../../../../studio/copy/plan';
import { SourceAsk } from '../../../../studio/plan/SourceAsk';
import { useYouTubeConnect } from '../../../../studio/plan/useYouTubeConnect';
import { Button, YouTubeLogo } from '../../../../studio/ui';
import type { ChannelAuditConnectionStatus } from '../../../../types/ctr';

interface ChannelAuditConnectBannerProps {
  /** Often absent on older audits: the same as not connected. */
  connectionStatus?: ChannelAuditConnectionStatus;
}

/** An audit made from public numbers asks for the creator's own, or says why it lost them. */
export const ChannelAuditConnectBanner: React.FC<ChannelAuditConnectBannerProps> = ({ connectionStatus }) => {
  const { start, starting, error } = useYouTubeConnect();
  const { source } = copy;
  const [text, action] = connectionStatus === 'mismatched' ? [source.mismatched, source.connectOther]
    : connectionStatus === 'reauth_required' ? [source.expired, source.reconnect]
      : [source.ask, source.connect];
  return (
    <SourceAsk text={text} info={source.connectInfo} error={error}>
      <Button loading={starting} onClick={start}>{action} <YouTubeLogo /></Button>
    </SourceAsk>
  );
};

export default ChannelAuditConnectBanner;
