import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { studioProject } from '../../../tests/fixtures/studio';
import { publicAudit, showReport, video } from '../testing/report';

jest.mock('../../../hooks/useStudioAccount', () => ({ ...jest.requireActual('../../../hooks/useStudioAccount'), useStudioAccount: jest.fn() }));
jest.mock('../../../hooks/useStudioOperation', () => ({ ...jest.requireActual('../../../hooks/useStudioOperation'), studioStartKey: () => 'persistent-handoff-key' }));
jest.mock('../../../api/thumbnailStudio', () => ({
  ...jest.requireActual('../../../api/thumbnailStudio'),
  thumbnailStudioApi: { channelContext: jest.fn(), channelProjects: jest.fn(), profiles: jest.fn() },
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
const LONG = 'abcdefghijk';
const UNSURE = 'lmnopqrstuv';
const audit = {
  ...publicAudit,
  id: 42,
  mode: 'connected',
  publicReview: undefined,
  perVideo: [
    { ...video, videoId: LONG, title: 'Real video title', metrics: { ctr: 0.15, impressions: 9000 } },
    { ...video, videoId: UNSURE, title: 'Another video' },
  ],
  experiments: [{ id: 'exp1', title: 'Test readable words', priority: 1, hypothesis: 'Private hypothesis', videoIds: [LONG, UNSURE], method: '', variantBrief: { thumbnail: 'Private advice', title: 'Optional title' } }],
};
const project = studioProject();

beforeEach(() => {
  jest.clearAllMocks();
  (useStudioAccount as jest.Mock).mockReturnValue('clerk:alice');
  api.profiles.mockResolvedValue({ items: [], nextCursor: null } as never);
  api.channelContext.mockResolvedValue({
    videos: [{ videoId: LONG, format: 'long', formatSource: 'youtube' }, { videoId: UNSURE, format: 'unknown', formatSource: 'unknown' }],
    eligibleExperiments: [{ experimentId: 'exp1', videoIds: [LONG, UNSURE] }],
  } as never);
  api.channelProjects.mockResolvedValue({
    projects: [project],
    review: [{ projectId: project.id, videoId: LONG, suggestedTitle: null, privateRecommendationExcluded: true, warnings: ['Private recommendations remain in your report.'] }],
  } as never);
});
const chooseSeveral = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Choose several videos' }));
  return screen.findByRole('dialog', { name: 'Create projects from this audit' });
};

it('makes the project in one click, sends only ids, and opens it', async () => {
  showReport(audit);
  fireEvent.click(screen.getByRole('button', { name: 'Create this thumbnail' }));
  await waitFor(() => expect(screen.getByTestId('address')).toHaveTextContent(`/ai-thumbnails/projects/${project.id}`));
  expect(api.channelProjects).toHaveBeenCalledTimes(1);
  expect(api.channelProjects).toHaveBeenCalledWith(42, { selections: [{ videoId: LONG, experimentId: 'exp1' }] }, 'persistent-handoff-key');
});

it('makes one project however fast the button is pressed', async () => {
  showReport(audit);
  const button = screen.getByRole('button', { name: 'Create this thumbnail' });
  fireEvent.click(button);
  fireEvent.click(button);
  await waitFor(() => expect(screen.getByTestId('address')).toHaveTextContent('/projects/'));
  expect(api.channelProjects).toHaveBeenCalledTimes(1);
});

it('stays on the report and says what happened when the project is refused', async () => {
  api.channelProjects.mockRejectedValueOnce(Object.assign(new Error('x'), { response: { status: 409, data: { error: { code: 'CONFLICT', message: 'This video is no longer in your audit.' } } } }));
  showReport(audit);
  fireEvent.click(screen.getByRole('button', { name: 'Create this thumbnail' }));
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(screen.getByTestId('address')).toHaveTextContent('/ai-thumbnails/channel-audit?audit=1');
  expect(screen.getByRole('button', { name: 'Create this thumbnail' })).toBeEnabled();
});

it('keeps advice drawn from private numbers in the report when the server cannot make the project', async () => {
  api.channelContext.mockResolvedValue({ videos: [], eligibleExperiments: [] } as never);
  showReport(audit);
  fireEvent.click(screen.getByRole('button', { name: 'Create this thumbnail' }));
  await waitFor(() => expect(screen.getByTestId('address')).not.toHaveTextContent('channel-audit'));
  expect(decodeURIComponent(screen.getByTestId('address').textContent!)).not.toMatch(/Private/);
  expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toMatch(/Private/);
  expect(api.channelProjects).not.toHaveBeenCalled();
});

it('prepares only the chosen ids and shows what was left out before any image is made', async () => {
  showReport(audit);
  const dialog = await chooseSeveral();
  fireEvent.click(within(dialog).getByRole('checkbox', { name: /Real video title/ }));
  fireEvent.click(within(dialog).getByRole('button', { name: 'Create 1 project' }));
  expect(await screen.findByText('Private recommendations remain in your report.')).toBeInTheDocument();
  expect(api.channelProjects).toHaveBeenCalledWith(42, { selections: [{ videoId: LONG, experimentId: 'exp1' }] }, 'persistent-handoff-key');
  expect(JSON.stringify(api.channelProjects.mock.calls[0])).not.toMatch(/ctr|impressions|Private advice|Private hypothesis/);
});

it('keeps a video of unknown format out of the long videos, without guessing from its length', async () => {
  showReport(audit);
  const dialog = await chooseSeveral();
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Long videos' }));
  expect(within(dialog).queryByRole('checkbox', { name: /Another video/ })).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('radio', { name: 'Shorts' })).not.toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Format unknown' }));
  expect(within(dialog).getByRole('checkbox', { name: /Another video/ })).toBeInTheDocument();
  expect(within(dialog).queryByRole('checkbox', { name: /Real video title/ })).not.toBeInTheDocument();
});

it('asks nothing for a visitor', () => {
  (useStudioAccount as jest.Mock).mockReturnValue('anonymous');
  showReport(audit);
  expect(screen.queryByRole('button', { name: 'Choose several videos' })).not.toBeInTheDocument();
  expect(api.channelContext).not.toHaveBeenCalled();
});
