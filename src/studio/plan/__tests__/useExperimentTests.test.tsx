import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ctrApi from '../../../api/ctr';
import { useExperimentTests } from '../useExperimentTests';

jest.mock('../../../api/ctr', () => ({ __esModule: true, default: { updateAuditExperiment: jest.fn() } }));

/** A row of a thumbnail to remake: what happened so far, and the form. */
function Row({ audit }: { audit: any }) {
  const tests = useExperimentTests(audit);
  return <>{tests.stateOf('e1') && <p>{tests.stateOf('e1')}</p>}{tests.formOf('e1')}</>;
}

const update = ctrApi.updateAuditExperiment as jest.Mock;
const audit: any = {
  id: 42,
  experiments: [{ id: 'e1', title: 'Destination first', variantBrief: { thumbnail: 'Use an authentic scene' } }],
  connectedAnalysis: { asOf: '2026-10-03T00:00:00Z', videos: [] },
};
const saved = (fields: object) => ({ experimentId: 'e1', source: 'creator_reported', updatedAt: '2026-10-03', events: [], ...fields });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save test' }));

beforeEach(() => jest.clearAllMocks());

it('has nothing to follow in an audit made from public numbers', () => {
  const { container } = render(<Row audit={{ ...audit, connectedAnalysis: undefined }} />);
  expect(container).toBeEmptyDOMElement();
});

it('saves preparation only after persistence succeeds, with visible feedback', async () => {
  update.mockResolvedValueOnce([saved({ status: 'prepared' })]);
  render(<Row audit={audit} />);
  // Nothing was tried yet, so the row says nothing.
  expect(screen.queryByText('Ready to test')).toBeNull();
  save();
  expect(screen.queryByRole('status')).toBeNull();
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
  expect(update).toHaveBeenCalledWith(42, 'e1', { status: 'prepared' });
  expect(screen.getByText('Ready to test')).toBeInTheDocument();
});

it('shows failure without presenting an unsaved result as recorded', async () => {
  update.mockRejectedValueOnce(Error('offline'));
  render(<Row audit={audit} />);
  save();
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('wasn’t saved'));
  expect(screen.queryByRole('status')).toBeNull();
  expect(screen.queryByText('Ready to test')).toBeNull();
});

it('restores an inconclusive saved native-test outcome on reopening', () => {
  const row = saved({ status: 'completed', result: 'inconclusive', startDate: '2026-09-01', endDate: '2026-09-10', note: 'No conclusion' });
  render(<Row audit={{ ...audit, experimentTracking: [row] }} />);
  expect(screen.getByRole('radio', { name: 'Done' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Inconclusive' })).toBeChecked();
  expect(screen.getByLabelText('Started')).toHaveValue('2026-09-01');
  expect(screen.getByLabelText('Ended')).toHaveValue('2026-09-10');
  expect(screen.getByLabelText('Notes')).toHaveValue('No conclusion');
  expect(screen.queryByLabelText('Winning thumbnail')).toBeNull();
});

it('supports declaring an equal outcome', async () => {
  update.mockResolvedValueOnce([]);
  render(<Row audit={audit} />);
  fireEvent.click(screen.getByRole('radio', { name: 'Done' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Same' }));
  fireEvent.change(screen.getByLabelText('Started'), { target: { value: '2026-09-01' } });
  fireEvent.change(screen.getByLabelText('Ended'), { target: { value: '2026-09-10' } });
  save();
  await waitFor(() => expect(update).toHaveBeenCalledWith(42, 'e1', { status: 'completed', result: 'performed_same', startDate: '2026-09-01', endDate: '2026-09-10' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved'));
});

it('asks for the winner and the dates only when the state needs them, and names the winner in the row', async () => {
  update.mockResolvedValueOnce([saved({ status: 'completed', result: 'winner', winner: 'Two prices', startDate: '2026-09-01', endDate: '2026-09-10' })]);
  render(<Row audit={audit} />);
  expect(screen.queryByLabelText('Started')).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 'Running' }));
  expect(screen.getByLabelText('Started')).toBeRequired();
  expect(screen.queryByLabelText('Ended')).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 'Done' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Winner' }));
  expect(screen.getByLabelText('Ended')).toBeRequired();
  expect(screen.getByLabelText('Winning thumbnail')).toBeRequired();
  fireEvent.change(screen.getByLabelText('Started'), { target: { value: '2026-09-01' } });
  fireEvent.change(screen.getByLabelText('Ended'), { target: { value: '2026-09-10' } });
  fireEvent.change(screen.getByLabelText('Winning thumbnail'), { target: { value: 'Two prices' } });
  save();
  expect(await screen.findByText('Winner: Two prices')).toBeInTheDocument();
  expect(update).toHaveBeenCalledWith(42, 'e1', { status: 'completed', result: 'winner', winner: 'Two prices', startDate: '2026-09-01', endDate: '2026-09-10' });
});
