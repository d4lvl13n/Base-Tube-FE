import React, { createContext, useContext, useMemo } from 'react';
import type { ChannelPackagingAuditV2 } from '../../types/ctr';
import { videoFinder, type FindVideo } from '../plan/readNumbers';
import { useCreateThumbnail, type CreateThumbnail } from './useCreateThumbnail';
import { useHandoff, type Handoff } from './useHandoff';

interface ReportValue {
  audit: ChannelPackagingAuditV2;
  find: FindVideo;
  /** The title of a video, or its id when the audit does not carry it. */
  titleOf: (videoId: string) => string;
  openVideo: (videoId: string) => void;
  openReference: (videoId: string) => void;
  handoff: Handoff;
  create: CreateThumbnail;
}

const Context = createContext<ReportValue | null>(null);

export interface ReportProviderProps {
  audit: ChannelPackagingAuditV2;
  onOpenVideo: (videoId: string) => void;
  onOpenReference: (videoId: string) => void;
  children: React.ReactNode;
}

/** What every part of one report needs: the audit, its videos, and what can be done with them. */
export function ReportProvider({ audit, onOpenVideo, onOpenReference, children }: ReportProviderProps) {
  const find = useMemo(() => videoFinder(audit), [audit]);
  const handoff = useHandoff(audit);
  const create = useCreateThumbnail(audit, handoff);
  const value: ReportValue = { audit, find, titleOf: (id) => find(id)?.title || id, openVideo: onOpenVideo, openReference: onOpenReference, handoff, create };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useReport(): ReportValue {
  const value = useContext(Context);
  if (!value) throw new Error('useReport needs a ReportProvider');
  return value;
}
