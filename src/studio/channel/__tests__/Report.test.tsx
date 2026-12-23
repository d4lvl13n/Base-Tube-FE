import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import ctrApi from '../../../api/ctr';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { decision, publicAudit, showReport, video, withReview } from '../testing/report';

jest.mock('../../../api/ctr', () => ({ __esModule: true, default: { exportChannelAudit: jest.fn(), updateAuditExperiment: jest.fn() } }));
jest.mock('../../../hooks/useStudioAccount', () => ({ ...jest.requireActual('../../../hooks/useStudioAccount'), useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/thumbnailStudio', () => ({
  ...jest.requireActual('../../../api/thumbnailStudio'),
  thumbnailStudioApi: { channelContext: jest.fn(), channelProjects: jest.fn(), profiles: jest.fn() },
}));
const connected = {
  asOf: '2026-10-03T00:00:00Z',
  window: { start: '2026-09-05', end: '2026-10-02' },
  comparisonsEnabled: true,
  selectionMode: 'connected_opportunities',
  limitations: ['Observational comparison only'],
  videos: [{
    videoId: 'v1', title: 'Guide', selected: true, kind: 'packaging_opportunity', summary: 'Still exposed with lower CTR', nextAction: 'Prepare a native test', selectionReason: 'Current exposure',
    impressions: 5000, ctr: 2, averageViewPercentage: 45, source: 'browse', trafficBasis: 'impressions', baselineCtr: 6, baselineViewPercentage: 45, peers: [], missingInformation: ['Native result not verified'],
  }],
};

const exportReport = ctrApi.exportChannelAudit as jest.Mock;
const CREATE = { name: 'Create this thumbnail' };
const openMenu = () => fireEvent.keyDown(screen.getByRole('button', { name: 'More actions' }), { key: 'Enter' });

beforeEach(() => {
  jest.clearAllMocks();
  (thumbnailStudioApi.channelContext as jest.Mock).mockResolvedValue({ videos: [], eligibleExperiments: [] });
  (thumbnailStudioApi.profiles as jest.Mock).mockResolvedValue({ items: [], nextCursor: null });
});

describe('what to do next', () => {
  it('shows one suggestion with its proof, its reason, a title and the button that starts it', () => {
    showReport(publicAudit);
    expect(screen.getByRole('heading', { level: 1, name: 'Garter' })).toBeInTheDocument();
    expect(screen.getAllByText('The text covers the person in red.')).toHaveLength(1);
    expect(screen.getByText('The subject may be harder to identify')).toBeInTheDocument();
    expect(screen.getByText('Place the label in the empty upper area')).toBeInTheDocument();
    expect(screen.getByText('Socotra 4K, a relaxing journey')).toBeInTheDocument();
    expect(screen.getByRole('button', CREATE)).toBeEnabled();
  });

  it('shows the test and the correction of an audit without a plan', () => {
    const review = { decisions: [{ id: 'd1', title: 'Align the review label', evidence: [{ videoId: 'c', observationIndex: 0 }], possibleIssue: 'The thumbnail says test, the description says review.', change: 'Use one label.' }] };
    const item = (videoId: string, title: string, views: number) => ({ ...video, videoId, title, views });
    showReport({
      schemaVersion: 2, id: 1, mode: 'preview', channel: { title: 'Mag', subscribers: 427000, videosAnalyzed: 3 },
      perVideo: [item('a', 'Most viewed review', 60000), item('b', 'Usual review', 30000), item('c', 'Quiet review', 9000)],
      reviewQueue: { medianViews: 30000 }, swipeFile: { examples: [] }, publicReview: review,
      experiments: [{ id: 'e1', title: 'Verdict', hypothesis: 'A clearer verdict may read faster.', variantBrief: { thumbnail: 'Game art with one word: "PRENANT".' }, method: 'Test & Compare', priority: 1, videoIds: ['c'] }],
    });
    const remakes = screen.getByRole('region', { name: 'Thumbnails to remake' });
    expect(within(remakes).getByText('Game art with one word: "PRENANT".')).toBeInTheDocument();
    expect(within(remakes).getByRole('button', CREATE)).toBeInTheDocument();
    const corrections = screen.getByRole('region', { name: 'Fixes on YouTube' });
    expect(within(corrections).getByText('Align the review label')).toBeInTheDocument();
    expect(within(corrections).getByText('Use one label.')).toBeInTheDocument();
    expect(within(corrections).queryByRole('button', CREATE)).not.toBeInTheDocument();
  });

  it.each([null, 0])('says that the subscribers could not be read, never 0 (%s)', (subscribers) => {
    showReport({ ...publicAudit, channel: { ...publicAudit.channel, subscribers } });
    expect(screen.getByText(/Subscribers unavailable/)).toBeInTheDocument();
    expect(screen.queryByText(/\b0 subscribers/)).not.toBeInTheDocument();
  });

  it('says that a test result is declared by the creator, inside the closed line that follows it', () => {
    showReport({ ...publicAudit, mode: 'connected', connectedAnalysis: connected });
    const line = screen.getByText(/YouTube does not share the result with Base\.Tube/).closest('details');
    expect(line).not.toBeNull();
    expect(line).not.toHaveAttribute('open');
  });

  it('accepts that nothing is wrong, without inventing a suggestion', () => {
    showReport(withReview({ decisions: [], noIssueVideoIds: ['v1'] }, { experiments: [] }));
    expect(screen.getByText(/No problem found/)).toBeInTheDocument();
    expect(screen.queryByRole('button', CREATE)).not.toBeInTheDocument();
  });

  it('tells how reliable the observation is apart from how sure the problem is, and that the effect is unknown', () => {
    showReport(withReview({
      decisions: [{
        ...decision, category: 'composition_adjustment', performanceEffect: 'unknown',
        observationReliability: { level: 'high', reason: 'Second automated image read' },
        confidence: { level: 'medium', reason: 'The person remains recognizable' },
        counterEvidence: 'The letter opening may deliberately frame the person',
      }],
    }));
    expect(screen.getByText('A layout change')).toBeInTheDocument();
    expect(screen.getByText(/What we saw: high/)).toBeInTheDocument();
    expect(screen.getByText(/That it is a problem: medium/)).toBeInTheDocument();
    expect(screen.getByText(/their effect on views is unknown/)).toBeVisible();
    expect(screen.getByText(/The letter opening may deliberately/).closest('details')).not.toHaveAttribute('open');
    expect(screen.getByRole('button', { name: 'Open “Socotra”' })).toBeVisible();
  });

  it('gives what is needed to make the new thumbnail, next to the button that makes it', () => {
    showReport(withReview({
      decisions: [{ ...decision, visualPlan: { subject: 'Authentic coastline frame', composition: 'Label in the empty upper third', text: 'SOCOTRA', titleContribution: 'The title says it is for television', preserve: ['Logo', 'Colors'], requiredSource: 'Use an actual frame from the film' } }],
    }));
    expect(screen.getByText('Authentic coastline frame')).toBeInTheDocument();
    expect(screen.getByText('Use an actual frame from the film')).toBeInTheDocument();
    expect(screen.getByRole('button', CREATE)).toBeInTheDocument();
  });

  it('offers no new thumbnail for a fix that only changes words, and names what was not read', () => {
    showReport(withReview({
      decisions: [],
      editorialTasks: [{ id: 'check', title: 'Verify the music', evidence: [{ videoId: 'v1', observationIndex: 0 }], metadataEvidence: [], instruction: 'Listen before changing the label', reason: 'Audio not checked', completionCheck: 'The labels agree' }],
      videoAssessments: [{ videoId: 'v1', status: 'verification_needed', checked: ['title', 'thumbnail'], notChecked: [{ source: 'description', reason: 'not_retrieved' }], summary: 'Description coherence was not verified.' }],
    }, { experiments: [] }));
    expect(screen.getByRole('region', { name: 'Fixes on YouTube' })).toBeInTheDocument();
    expect(screen.getByText('Listen before changing the label')).toBeInTheDocument();
    expect(screen.queryByRole('button', CREATE)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open “Socotra”' }));
    const sheet = screen.getByRole('dialog', { name: 'Socotra' });
    expect(within(sheet).getByText('Description coherence was not verified.')).toBeInTheDocument();
    expect(within(sheet).getByText('Not read: description (not loaded).')).toBeInTheDocument();
  });

  it('keeps an old video apart from what is worth doing now, and says what is still unknown', () => {
    showReport(withReview({
      decisions: [{
        ...decision,
        actionAssessment: {
          packaging: { status: 'possible_improvement', reason: 'Outcome could be clearer' },
          opportunity: { status: 'monitor_reactivation', rationale: 'Old guide; no current-interest evidence', selection: [{ videoId: 'v1', whyVideo: 'Useful evergreen guide', whyNow: 'Prepare only until renewed interest is corroborated', missingInformation: ['Current impressions in Studio'] }] },
          effort: { level: 'medium', reason: 'Select an authentic frame', requiredSource: 'Original footage' },
          decisionRule: 'Monitor; do not spend on a test without exposure',
        },
      }],
      recommendationHistory: { previousAsOf: '2026-10-01', reused: true, reasons: [], entries: [{ kind: 'decision', previous: { ...decision, change: 'Previous composition' }, status: 'retained', explanation: 'Identical sources retained' }] },
    }));
    expect(screen.getByText('Wait for new interest')).toBeVisible();
    expect(screen.getByText('Possible improvement')).toBeInTheDocument();
    expect(screen.getByText('Why this video now')).toBeInTheDocument();
    expect(screen.getByText('Still needed: Current impressions in Studio')).toBeInTheDocument();
    expect(screen.getByText('Original footage')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sources and limits' }));
    expect(screen.getByText('Suggested before: Previous composition')).toBeInTheDocument();
    expect(screen.getByText('Public data only.')).toBeInTheDocument();
  });
});

describe('the report itself', () => {
  it('keeps the tab in the address and draws no tab without content', () => {
    showReport({ ...publicAudit, mode: 'connected' });
    expect(screen.queryByRole('tab', { name: 'Other channels' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Numbers' })).not.toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Your videos' }), { button: 0 });
    expect(screen.getByTestId('address')).toHaveTextContent('/ai-thumbnails/channel-audit?audit=1&view=videos');
    expect(screen.getByText('Keep the authentic scene')).toBeInTheDocument();
  });

  it('opens the video of the address, and closing it keeps the report and the tab', async () => {
    showReport(publicAudit, { search: '?audit=1&view=videos&video=v1' });
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Socotra' })).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByTestId('address').textContent).toBe('/ai-thumbnails/channel-audit?audit=1&view=videos');
  });

  it('refuses the download of a report that could not be saved, and says why', async () => {
    showReport({ ...publicAudit, id: undefined });
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    openMenu();
    expect(await screen.findByRole('menuitem', { name: 'Download report' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('keeps the report when its download fails', async () => {
    exportReport.mockRejectedValueOnce(Error('network'));
    showReport(publicAudit);
    openMenu();
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Download report' }));
    expect(await screen.findByText(/Your saved audit is still available/)).toBeInTheDocument();
    expect(exportReport).toHaveBeenCalledWith(1);
    expect(screen.getByText('Place the label in the empty upper area')).toBeInTheDocument();
  });

  it('starts one fresh audit per click, says what happens to this report, and waits while it runs', () => {
    const onRerun = jest.fn();
    const view = showReport(publicAudit, { onRerun });
    const fresh = screen.getByRole('button', { name: 'Run fresh audit' });
    expect(fresh).toHaveAccessibleDescription('Creates a new report. This one stays in History.');
    fireEvent.click(fresh);
    expect(onRerun).toHaveBeenCalledTimes(1);
    view.unmount();
    showReport(publicAudit, { onRerun, rerunning: true });
    const running = screen.getByRole('button', { name: 'Running fresh audit…' });
    expect(running).toBeDisabled();
    expect(running).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(running);
    expect(onRerun).toHaveBeenCalledTimes(1);
  });

  it('offers no fresh audit when the channel of the report is not known', () => {
    showReport(publicAudit);
    expect(screen.queryByRole('button', { name: /fresh audit/ })).not.toBeInTheDocument();
  });

  it('still opens a report of the first version', () => {
    showReport({ channel: { title: 'Old channel' }, headline: 'Too many words', perVideo: [{ videoId: 'x', title: 'First video', views: 10, thumbnailUrl: '/x.jpg', issues: ['Small text'], fix: 'Use two words' }] });
    expect(screen.getByRole('heading', { level: 1, name: 'Old channel' })).toBeInTheDocument();
    expect(screen.getByText('Use two words')).toBeInTheDocument();
    expect(screen.getByText('Small text')).toBeInTheDocument();
  });
});

describe('other channels', () => {
  it('rounds the ratio and lists the very videos it was compared with', () => {
    const reference = {
      videoId: 'ref1', title: 'Reference journey', thumbnailUrl: 'https://i.ytimg.com/ref.jpg', url: 'https://www.youtube.com/watch?v=ref1', channelTitle: 'Peer', viewCount: 65000, observed: [],
      baseline: {
        ratio: 48.91, isOutlier: true, medianViews: 1329, sampleSize: 5, caveat: 'Lifetime views; no causality.',
        provenance: {
          asOf: '2026-10-03', excluded: [],
          rules: { minimumPeers: 5, minimumMedianViews: 100, ageDays: { minExclusive: 30, maxInclusive: 180 }, durationSeconds: { minExclusive: 1200, maxInclusive: 3600 }, ageSource: 'Relative date approximate' },
          members: [{ videoId: 'peer1', title: 'Included reference peer', url: 'https://www.youtube.com/watch?v=peer1', viewCount: 1329, publishedText: '2 months ago', approximateAgeDays: 60, durationSeconds: 1500 }],
        },
      },
    };
    showReport({ ...publicAudit, publicResearch: { ...publicAudit.publicResearch, references: [reference] } }, { search: '?audit=1&view=peers' });
    fireEvent.click(screen.getByRole('button', { name: /Reference journey/ }));
    const sheet = screen.getByRole('dialog', { name: 'Reference journey' });
    expect(within(sheet).getByText('About 49× the median of its channel')).toBeInTheDocument();
    expect(screen.queryByText(/48\.91/)).not.toBeInTheDocument();
    expect(within(sheet).getByText('Included reference peer')).toBeInTheDocument();
    expect(within(sheet).getByText('Published 30 to 180 days before.')).toBeInTheDocument();
    expect(within(sheet).getByText('Lifetime views; no causality.')).toBeInTheDocument();
  });
});

describe('with the numbers of the creator', () => {
  const show = (analysis: object) => showReport({ ...publicAudit, mode: 'connected', connectedAnalysis: { ...connected, ...analysis } }, { search: '?audit=1&view=numbers' });

  it('says which video, why now, for which period, and that the advice does not move', () => {
    show({});
    expect(screen.getByText('Prepare a native test')).toBeInTheDocument();
    expect(screen.getByText('Sep 5 – Oct 2')).toBeInTheDocument();
    expect(screen.getByText('Current exposure')).toBeInTheDocument();
    expect(screen.getByText('Native result not verified')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /About videos that need you first/i }));
    expect(screen.getAllByText(/recommendations do not silently change/).length).toBeGreaterThan(0);
  });

  it('does not call private numbers public, and tells when the first ones arrive', () => {
    const view = show({});
    expect(screen.getByText(/^Based on your numbers and public YouTube data from Oct 3, 2026/)).toBeInTheDocument();
    view.unmount();
    showReport({ ...publicAudit, analyticsStatus: 'syncing' }, { search: '?audit=1&view=videos' });
    expect(screen.getByText(/^Based on public YouTube data from Oct 3, 2026/)).toBeInTheDocument();
    expect(screen.getByText(/The first numbers can take up to 48 hours/)).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Numbers' })).not.toBeInTheDocument();
  });

  it('says when nothing could be compared and the videos come from public data', () => {
    show({ comparisonsEnabled: false, selectionMode: 'public_fallback' });
    expect(screen.getByText(/comparisons are not available/)).toBeInTheDocument();
    expect(screen.getByText(/chosen from public data/)).toBeInTheDocument();
  });
});
