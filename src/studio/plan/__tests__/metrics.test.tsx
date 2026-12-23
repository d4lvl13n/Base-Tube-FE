import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { VideoMetricCards } from '../../../components/pages/CTREngine/components/VideoMetricCards';
import { availabilityWording, columnNotes, formatViewWindow, hasVideoMetrics, readMeasures, readSources } from '../metrics';
import { VideoMetricsTable } from '../VideoMetricsTable';

const youtube = { id: 'yt', trust: 'verified', source: 'youtube_analytics', asOf: '2026-09-30T10:00:00Z', coverage: { kind: 'date_range', startDate: '2026-09-01', endDate: '2026-09-28' } };
const file = { id: 'csv', trust: 'self_reported', source: 'studio_csv', asOf: '2026-09-29T10:00:00Z', coverage: { kind: 'lifetime', endDate: '2026-09-28' } };
const ready = (datasetId: string) => ({ state: 'ready', datasetId });
const metrics = (fields: any = {}): any => ({
  schemaVersion: '2.1', impressions: 48_200, ctr: 4.26, averageViewPercentage: 41.7, averageViewDuration: 402, subscribersGained: 0, subscribersGainedPerThousandViews: 0, analyticsViews: 2100,
  baselineDelta: null, traffic: null, evidenceStrength: 'observational', datasets: [youtube],
  ...fields,
  availability: { impressions: ready('yt'), ctr: ready('yt'), averageViewPercentage: ready('yt'), averageViewDuration: ready('yt'), subscribersGained: ready('yt'), subscribersGainedPerThousandViews: ready('yt'), analyticsViews: ready('yt'), baselineDelta: { state: 'suppressed', reason: 'no_valid_cohort' }, traffic: { state: 'unavailable', reason: 'query_failed' }, ...fields.availability },
});
const valueOf = (all: any, key: string) => { const { main, more } = readMeasures(all); return [...main, ...more].find((measure) => measure.key === key)!; };

describe('a missing number', () => {
  it('is never a zero: it says why it is missing', () => {
    const all = metrics({ impressions: null, ctr: null, availability: { impressions: { state: 'syncing' }, ctr: { state: 'suppressed', reason: 'low_impressions' } } });
    expect(valueOf(all, 'impressions')).toMatchObject({ value: null, absence: { label: 'Arrives within 48 hours', tone: 'syncing' } });
    expect(valueOf(all, 'ctr')).toMatchObject({ value: null, absence: { label: 'Too few to judge' } });
    // Without a rate there is no evidence to judge either.
    expect(valueOf(all, 'evidence')).toMatchObject({ value: null, absence: { label: 'Too few to judge' } });
    expect(valueOf(all, 'baselineDelta').absence?.label).toBe('No similar video');
    expect(valueOf(all, 'traffic').absence?.label).toBe('Not loaded');
  });

  it('is told from a real zero', () => {
    expect(valueOf(metrics(), 'subscribersGained')).toMatchObject({ value: '0', absence: null });
  });

  it('stays missing when the server says ready but sends nothing', () => {
    expect(valueOf(metrics({ ctr: null }), 'ctr')).toMatchObject({ value: null, absence: { label: 'Not reported' } });
  });

  it.each([
    [{ state: 'not_provided' }, 'Not in your file'],
    [{ state: 'suppressed', reason: 'coverage_mismatch' }, 'Other period'],
    [{ state: 'unavailable', reason: 'invalid_source_data' }, 'Not readable'],
    [{ state: 'unavailable', reason: 'unsupported' }, 'Not available'],
    [undefined, 'Not reported'],
  ])('has one wording for each reason: %j', (availability: any, label) => {
    expect(availabilityWording(availability)?.label).toBe(label);
  });
});

it('always names the period of the views', () => {
  expect(formatViewWindow(youtube as any)).toBe('last 28 days');
  expect(formatViewWindow(file as any)).toBe('lifetime');
  expect(valueOf(metrics(), 'analyticsViews')).toMatchObject({ label: 'Views, last 28 days', value: '2.1K' });
});

it('says which number comes from a file when the sources are mixed, and only then', () => {
  const mixed = metrics({ datasets: [youtube, file], availability: { impressions: ready('csv') } });
  expect(valueOf(mixed, 'impressions').fromFile).toBe(true);
  expect(valueOf(mixed, 'ctr').fromFile).toBe(false);
  expect(valueOf(metrics({ datasets: [file], availability: { impressions: ready('csv') } }), 'impressions').fromFile).toBe(false);
});

it('keeps the strength of the evidence apart from the source', () => {
  const weak = metrics({ evidenceStrength: 'insufficient' });
  expect(valueOf(weak, 'ctr')).toMatchObject({ value: '4.3%', weak: true });
  expect(valueOf(weak, 'evidence').value).toBe('Too few to judge');
  expect(valueOf(weak, 'source-yt')).toMatchObject({ label: 'YouTube Analytics', value: 'Sep 1 – Sep 28' });
});

it('shows three measures of one video, and the rest on demand', () => {
  render(<VideoMetricCards metrics={metrics()} />);
  expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(['Impressions', 'Click-through rate', 'Average viewed']);
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  expect(screen.getByText('6:42')).toBeInTheDocument();
  expect(screen.getByText('Views, last 28 days')).toBeInTheDocument();
});

describe('the table of videos', () => {
  const videos: any[] = [
    { videoId: 'small', title: 'Small', thumbnailUrl: '/s.jpg', metrics: metrics({ impressions: 900 }) },
    { videoId: 'public', title: 'Public only', thumbnailUrl: '/p.jpg' },
    { videoId: 'big', title: 'Big', thumbnailUrl: '/b.jpg', metrics: metrics() },
  ];

  it('draws nothing without private numbers', () => {
    expect(hasVideoMetrics([videos[1]])).toBe(false);
    const { container } = render(<VideoMetricsTable videos={[videos[1]]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('puts the most shown video first and opens it', () => {
    const open = jest.fn();
    render(<VideoMetricsTable videos={videos} onOpenVideo={open} />);
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((row) => within(row).getByRole('button').textContent)).toEqual([expect.stringMatching(/^Big.*48\.2K.*4\.3%.*41\.7%$/), expect.stringMatching(/^Small.*900/)]);
    fireEvent.click(within(rows[1]).getByRole('button'));
    expect(open).toHaveBeenCalledWith('small');
  });

  it('says once, in the header, what is true of a whole column', () => {
    const syncing = { impressions: null, ctr: null, availability: { impressions: { state: 'syncing' }, ctr: { state: 'syncing' } } };
    expect(readSources([{ metrics: metrics(syncing) }, { metrics: metrics(syncing) }] as any).notes).toEqual({ impressions: 'Arrives within 48 hours', ctr: 'Arrives within 48 hours' });
    expect(readSources([{ metrics: metrics(syncing) }, { metrics: metrics() }] as any).notes).toEqual({});
    const { main } = readMeasures(metrics(syncing));
    expect(columnNotes(main, { impressions: 'Arrives within 48 hours', ctr: 'Arrives within 48 hours' })).toEqual(['Impressions, click-through rate: arrives within 48 hours']);
    const mixed = metrics({ datasets: [youtube, file], availability: { impressions: ready('csv') } });
    expect(readSources([{ metrics: mixed }] as any)).toMatchObject({ notes: { impressions: 'From your file' }, info: expect.stringMatching(/^Impressions: from the YouTube Studio file/), period: '' });
  });

  it('keeps the reason of one video when the rest of the column comes from a file', () => {
    const both = { datasets: [youtube, file] };
    const shown = metrics({ ...both, availability: { ctr: ready('csv') } });
    const hardly = metrics({ ...both, impressions: 820, ctr: null, availability: { ctr: { state: 'suppressed', reason: 'low_impressions' } } });
    render(<VideoMetricsTable videos={[{ ...videos[2], metrics: shown }, { ...videos[0], metrics: hardly }]} />);
    expect(screen.getByText('From your file')).toBeInTheDocument();
    const reason = within(screen.getByText('Small').closest('summary')!).getByText('Too few to judge');
    expect(reason).not.toHaveClass('sm:sr-only');
    expect(reason.closest('.hidden')).toBeNull();
  });

  it('opens the other measures in place when no page is there to show the video', () => {
    render(<VideoMetricsTable videos={videos} />);
    expect(screen.queryByRole('button', { name: /Big/ })).toBeNull();
    expect(within(screen.getAllByRole('listitem')[0]).getByText('Average view duration')).toBeInTheDocument();
  });
});
