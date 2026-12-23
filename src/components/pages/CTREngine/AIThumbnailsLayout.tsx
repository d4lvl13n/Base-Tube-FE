import React from 'react';
import type { CTRUsageAccess } from '../../../types/ctr';
import { StudioShell, useInsideShell } from '../../../studio/shell';

interface AIThumbnailsLayoutProps {
  children: React.ReactNode;
  usageAccess?: CTRUsageAccess | null;
  isLoadingQuota?: boolean;
}

/**
 * The frame of a Studio page. In the app the route already holds it, so the menu stays
 * in place from page to page and this draws nothing; a page shown alone gets its own.
 *
 * The email gate is mounted once above the routes (StudioFunnelBridge in App): signing in
 * replaces the page, and the gate must survive it.
 */
export const AIThumbnailsLayout: React.FC<AIThumbnailsLayoutProps> = ({ children, usageAccess, isLoadingQuota }) => {
  const framed = useInsideShell();
  return framed ? <>{children}</> : <StudioShell usageAccess={usageAccess} isLoadingQuota={isLoadingQuota}>{children}</StudioShell>;
};

export default AIThumbnailsLayout;
