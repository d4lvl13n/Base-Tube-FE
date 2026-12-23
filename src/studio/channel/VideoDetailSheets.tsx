import React from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { ReferenceSheet } from './ReferenceSheet';
import { useReport } from './ReportContext';
import { VideoSheet } from './VideoSheet';

export interface VideoDetailSheetsProps {
  audit: ChannelPackagingAuditV2;
  videoId: string | null;
  referenceId: string | null;
  onClose: () => void;
}

/** The one video opened from the address, of this channel or of another. */
export function VideoDetailSheets({ audit, videoId, referenceId, onClose }: VideoDetailSheetsProps) {
  const { find } = useReport();
  const reference = audit.publicResearch?.references?.find((row) => row.videoId === referenceId);
  return (
    <>
      <VideoSheet video={find(videoId)} onClose={onClose} />
      <ReferenceSheet reference={reference} onClose={onClose} />
    </>
  );
}
