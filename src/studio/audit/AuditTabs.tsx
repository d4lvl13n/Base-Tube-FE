import React from 'react';
import { audit } from '../copy/audit';
import { LinkTabs, PageHeader } from '../ui';

const TABS = [
  { to: '/ai-thumbnails/audit', label: audit.tabs.thumbnail },
  { to: '/ai-thumbnails/channel-audit', label: audit.tabs.channel },
  { to: '/ai-thumbnails/history', label: audit.tabs.history },
];

/** The top of the three audit pages. */
export function AuditTabs({ actions }: { actions?: React.ReactNode } = {}) {
  return <PageHeader title={audit.title} actions={actions} tabs={<LinkTabs label={audit.title} items={TABS} />} />;
}
