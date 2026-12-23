import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThumbnailConceptComparison } from '../ThumbnailConceptComparison';
import { ctrApi } from '../../../api/ctr';

jest.mock('../../../api/ctr', () => ({ ctrApi: { getQuota: jest.fn(), auditThumbnail: jest.fn() } }));
const quota = ctrApi.getQuota as jest.Mock;
const audit = ctrApi.auditThumbnail as jest.Mock;
const concepts = [
  { id: 'a', imageUrl: 'https://example.com/a.png', name: 'Subject spotlight' },
  { id: 'b', imageUrl: 'https://example.com/b.png', name: 'In context' },
];
const context = { title: 'My camera', niche: 'tech' };
const access = { mode: 'credits', creditInfo: { available: 20, balance: 20, reserved: 0 }, pricing: { ctr: { auditWithPersonas: 3 } } };
const assessment = { overallScore: 8, confidence: 'medium', strengths: ['Clear subject'], weaknesses: ['Small text'], suggestions: ['Enlarge headline'], personaVotes: { votes: [{ personaName: 'Mobile Scroller', wouldClick: true, reasoning: 'Recognizable camera' }] } };
beforeEach(() => {
  jest.clearAllMocks();
  quota.mockResolvedValue(access);
  audit.mockResolvedValue({ audit: assessment });
});
it('requires an explicit click, shows the cost, and audits each real image with personas and identical context', async () => {
  render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  const button = await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' });
  expect(audit).not.toHaveBeenCalled();
  fireEvent.click(button);
  await screen.findByText('Comparison complete');
  expect(screen.queryByRole('button', { name: /^Compare/ })).not.toBeInTheDocument();
  expect(audit.mock.calls).toEqual(concepts.map(concept => [{ imageUrl: concept.imageUrl, includePersonas: true, context }]));
  expect(screen.getAllByText('8.0/10')).toHaveLength(2);
  expect(screen.getAllByText('Medium confidence')).toHaveLength(2);
  expect(screen.getAllByText(/Clear subject/)).toHaveLength(2);
  expect(screen.getAllByText('Mobile Scroller would click')).toHaveLength(2);
});
it('does not submit when the allowance is insufficient', async () => {
  quota.mockResolvedValue({ ...access, creditInfo: { available: 2 } });
  render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  const button = await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' });
  expect(button).toBeDisabled();
  expect(screen.getByRole('status')).toHaveTextContent('Not enough credits');
  fireEvent.click(button);
  expect(audit).not.toHaveBeenCalled();
});
it('preserves successful assessments and retries only the failed image', async () => {
  audit.mockResolvedValueOnce({ audit: assessment }).mockRejectedValueOnce(new Error('Temporary failure'));
  render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' }));
  const retry = await screen.findByRole('button', { name: 'Compare 1 thumbnail 3 credits' });
  expect(screen.getByText(/Temporary failure/)).toBeInTheDocument();
  fireEvent.click(retry);
  await screen.findByText('Comparison complete');
  expect(screen.queryByRole('button', { name: /^Compare/ })).not.toBeInTheDocument();
  expect(audit).toHaveBeenCalledTimes(3);
  expect(audit.mock.calls[2][0].imageUrl).toBe(concepts[1].imageUrl);
});
it('invalidates only an edited image without automatically paying for another audit', async () => {
  const view = render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' }));
  await screen.findByText('Comparison complete');
  expect(screen.queryByRole('button', { name: /^Compare/ })).not.toBeInTheDocument();
  view.rerender(<ThumbnailConceptComparison concepts={[{ ...concepts[0], imageUrl: 'https://example.com/edited.png' }, concepts[1]]} context={context} />);
  expect(screen.getAllByText('8.0/10')).toHaveLength(1);
  expect(audit).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: 'Compare 1 thumbnail 3 credits' }));
  await screen.findByText('Comparison complete');
  expect(screen.queryByRole('button', { name: /^Compare/ })).not.toBeInTheDocument();
  expect(audit.mock.calls[2][0].imageUrl).toBe('https://example.com/edited.png');
});
it('prevents duplicate clicks and stops queued audits when the images change', async () => {
  let finish!: (value: any) => void;
  audit.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const view = render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' }));
  fireEvent.click(screen.getByRole('button', { name: 'Comparing…' }));
  expect(audit).toHaveBeenCalledTimes(1);
  view.rerender(<ThumbnailConceptComparison concepts={[{ ...concepts[0], imageUrl: 'https://example.com/edited.png' }, concepts[1]]} context={context} />);
  await act(async () => finish({ audit: assessment }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Compare 2 thumbnails 6 credits' })).not.toBeDisabled());
  expect(audit).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('8.0/10')).not.toBeInTheDocument();
});
it('stops after a credit rejection instead of charging more queued assessments', async () => {
  audit.mockRejectedValueOnce({ response: { status: 402, data: { error: { message: 'Not enough credits' } } } });
  render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' }));
  await screen.findByRole('alert');
  expect(audit).toHaveBeenCalledTimes(1);
});
it('uses shared Studio access without reading or replacing it from operation responses', async () => {
  const refresh = jest.fn();
  const view = render(<ThumbnailConceptComparison concepts={concepts} context={context} usageAccess={access as any} onComplete={refresh} />);
  expect(quota).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Compare 2 thumbnails 6 credits' }));
  await screen.findByText('Comparison complete');
  expect(screen.queryByRole('button', { name: /^Compare/ })).not.toBeInTheDocument();
  expect(refresh).toHaveBeenCalledTimes(2);
  expect(screen.queryByText(/medium confidence/i)).not.toBeInTheDocument();
  expect(quota).not.toHaveBeenCalled();
  // The page's own balance decides, not the one read before the first comparison.
  const edited = [concepts[0], { ...concepts[1], imageUrl: 'https://example.com/edited.png' }];
  const withBalance = (available: number) => <ThumbnailConceptComparison concepts={edited} context={context} usageAccess={{ ...access, creditInfo: { available, balance: available, reserved: 0 } } as any} onComplete={refresh} />;
  view.rerender(withBalance(2));
  expect(screen.getByRole('button', { name: 'Compare 1 thumbnail 3 credits' })).toBeDisabled();
  view.rerender(withBalance(14));
  expect(screen.getByRole('button', { name: 'Compare 1 thumbnail 3 credits' })).toBeEnabled();
});
it('invalidates shared usage when a paid assessment settles after leaving the page', async () => {
  let finish!: (value: any) => void;
  audit.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const refresh = jest.fn();
  const view = render(<ThumbnailConceptComparison concepts={concepts} context={context} usageAccess={access as any} onComplete={refresh} />);
  fireEvent.click(screen.getByRole('button', { name: 'Compare 2 thumbnails 6 credits' }));
  view.unmount();
  await act(async () => finish({ audit: assessment }));
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(audit).toHaveBeenCalledTimes(1);
});
it('shows what a daily allowance pays for, without a price in credits', async () => {
  quota.mockResolvedValue({ mode: 'quota', quota: { audit: { remaining: 5 } } });
  render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  expect(await screen.findByRole('button', { name: 'Compare 2 thumbnails' })).toBeEnabled();
  expect(screen.getByText('Uses 2 audits. 5 left.')).toBeInTheDocument();
});
it('asks for the balance again before anything can be paid when it could not be read', async () => {
  quota.mockRejectedValueOnce(new Error('offline'));
  render(<ThumbnailConceptComparison concepts={concepts} context={context} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load');
  fireEvent.click(screen.getByRole('button', { name: 'Check my credits' }));
  expect(await screen.findByRole('button', { name: 'Compare 2 thumbnails 6 credits' })).toBeEnabled();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(audit).not.toHaveBeenCalled();
});
