import React from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Report, type ReportProps } from '../Report';

const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };

/** A report as the page shows it, with the address it writes. */
export function showReport(audit: unknown, { search = '?audit=1', ...props }: Partial<Omit<ReportProps, 'audit'>> & { search?: string } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/ai-thumbnails/channel-audit${search}`]}>
        <Routes>
          <Route path="/ai-thumbnails/channel-audit" element={<Report audit={audit as never} onReset={jest.fn()} rerunning={false} {...props} />} />
          <Route path="*" element={null} />
        </Routes>
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** One video with one thing to improve. */
export const video = { videoId: 'v1', title: 'Socotra', views: 1200, videoUrl: '', thumbnailUrl: '/socotra.jpg', observed: ['The text covers the person in red.'], hypothesis: '', experimentId: null };
export const decision = {
  id: 'd1',
  title: 'Reveal the person',
  evidence: [{ videoId: 'v1', observationIndex: 0 }],
  possibleIssue: 'The subject may be harder to identify',
  change: 'Place the label in the empty upper area',
  whyPriority: 'Preserve the visual point of interest',
  confidence: { level: 'high', reason: 'The overlap is visible' },
  titleOptions: [{ title: 'Socotra 4K, a relaxing journey', reason: 'States destination and viewing use' }],
  referenceVideoIds: [],
  referenceLessons: [],
  experimentId: 'exp-1',
};
export const publicAudit: any = {
  schemaVersion: 2,
  id: 1,
  mode: 'preview',
  channel: { title: 'Garter', subscribers: 11300, videosAnalyzed: 1 },
  reviewQueue: { medianViews: 1000, high: [], low: [] },
  swipeFile: { examples: [], searchQueries: [] },
  perVideo: [video],
  experiments: [{ id: 'exp-1', title: 'Reveal the person', hypothesis: '', priority: 1, videoIds: ['v1'], variantBrief: { thumbnail: 'Move label above the person' }, method: 'Test if available; allow an inconclusive result.' }],
  publicResearch: { asOf: '2026-10-03T00:00:00Z', references: [], suggestions: [], queries: ['Socotra aerial'], limitations: ['Public data only.'] },
  publicReview: {
    goal: { text: 'Relax on television', source: 'creator' },
    promise: { channel: 'Aerial films', titles: 'Destination', thumbnails: 'Music', publicContent: 'Long videos; not watched', assessment: 'Clarify the viewer use case' },
    strengths: [{ text: 'Keep the authentic scene', evidence: [{ videoId: 'v1', observationIndex: 0 }] }],
    decisions: [decision],
    noIssueVideoIds: [],
    limitations: ['CTR is unknown.'],
  },
};
export const withReview = (review: object, rest: object = {}) => ({ ...publicAudit, ...rest, publicReview: { ...publicAudit.publicReview, ...review } });
