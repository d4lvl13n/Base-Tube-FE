/**
 * The rules that keep an import honest:
 *
 * 1. The number format and the dates are NEVER chosen in advance. What the file looks like
 *    is only a badge, and the button stays off until the creator clicks: a wrong format
 *    multiplies every value in the file by 1,000.
 * 2. EVERY way of closing starts the next opening from zero. The page keeps the dialog
 *    mounted, so anything left (a checked format, a late answer) would come back.
 * 3. Only the last button saves, with the token of the check.
 */
import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import ctrApi from '../../../../../../api/ctr';
import { AnalyticsImportModal } from '../AnalyticsImportModal';

jest.mock('../../../../../../api/ctr', () => ({
  __esModule: true,
  ANALYTICS_IMPORT_UNAVAILABLE: 'ANALYTICS_IMPORT_UNAVAILABLE',
  default: { analyzeAnalyticsImport: jest.fn(), confirmAnalyticsImport: jest.fn(), commitAnalyticsImport: jest.fn() },
}));

const analyze = ctrApi.analyzeAnalyticsImport as jest.Mock;
const confirm = ctrApi.confirmAnalyticsImport as jest.Mock;
const commit = ctrApi.commitAnalyticsImport as jest.Mock;

const analysis = (fields: object = {}) => ({
  importId: 'imp_1', status: 'needs_confirmation', needsMapping: false, rowCount: 12,
  detectedColumns: [], suggestedMapping: { videoId: 0, impressions: 1 }, detectedCoverage: { kind: 'unknown' }, detectedLocale: 'fr',
  ...fields,
});
const checked = (fields: object = {}) => ({
  importId: 'imp_1', status: 'ready', committed: false, validationToken: 'token-1', matchedRows: 12, rejectedRows: 0,
  coverage: { kind: 'lifetime' }, importedAt: null, units: { impressions: 'count' }, ...fields,
});

const FORMATS = 'How are numbers written in this file?';
const chooseFile = (file = new File(['x'], 'export.csv')) => fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
const reachDates = async () => { chooseFile(); expect(await screen.findByText(FORMATS)).toBeInTheDocument(); };
const answerDates = () => { fireEvent.click(screen.getByRole('radio', { name: 'Lifetime totals' })); fireEvent.click(screen.getByRole('radio', { name: /1 234,56/ })); };
const choose = async (column: string, field: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: `What “${column}” is` }));
  fireEvent.click(await screen.findByRole('option', { name: field }));
  expect(await screen.findByRole('combobox', { name: `What “${column}” is` })).toHaveTextContent(field);
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const open = (props: object = {}) => render(<AnalyticsImportModal isOpen onClose={jest.fn()} onImported={jest.fn()} {...props} />);

beforeEach(() => {
  jest.clearAllMocks();
  analyze.mockResolvedValue(analysis());
  confirm.mockResolvedValue(checked());
  commit.mockResolvedValue(checked({ committed: true, validationToken: undefined }));
});

describe('number format and dates are clicks, never a prefill', () => {
  it('starts with nothing chosen, marks the detected format, and needs both answers', async () => {
    open();
    await reachDates();
    screen.getAllByRole('radio').forEach((radio) => expect(radio).not.toBeChecked());
    expect(screen.getByRole('radio', { name: /1 234,56.*French.*Looks like your file/ })).toBeInTheDocument();
    expect(screen.getAllByText('Looks like your file')).toHaveLength(1);

    // Dates alone do not unlock the button…
    fireEvent.click(screen.getByRole('radio', { name: 'Lifetime totals' }));
    const check = screen.getByRole('button', { name: 'Check the file' });
    expect(check).toBeDisabled();
    // …only the creator's own click on a format does.
    fireEvent.click(screen.getByRole('radio', { name: /1 234,56/ }));
    expect(check).toBeEnabled();
  });

  it('marks nothing when the format was not detected', async () => {
    analyze.mockResolvedValue(analysis({ detectedLocale: null }));
    open();
    await reachDates();
    expect(screen.queryByText('Looks like your file')).not.toBeInTheDocument();
  });

  it('fills the detected days in, and refuses a period that ends before it starts', async () => {
    analyze.mockResolvedValue(analysis({ detectedCoverage: { kind: 'date_range', startDate: '2026-09-01T00:00:00Z', endDate: '2026-09-28' } }));
    open();
    await reachDates();
    const period = screen.getByRole('radio', { name: /A period.*Looks like your file/ });
    expect(period).not.toBeChecked();
    fireEvent.click(period);
    fireEvent.click(screen.getByRole('radio', { name: /1,234.56/ }));
    expect(screen.getByLabelText('First day')).toHaveValue('2026-09-01');
    expect(screen.getByRole('button', { name: 'Check the file' })).toBeEnabled();
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2026-08-01' } });
    expect(screen.getByRole('alert')).toHaveTextContent('The first day must come before the last one.');
    expect(screen.getByRole('button', { name: 'Check the file' })).toBeDisabled();
  });
});

describe('every way of closing starts over', () => {
  const reopen = (rerender: (ui: React.ReactElement) => void, onClose: () => void) => {
    rerender(<AnalyticsImportModal isOpen={false} onClose={onClose} onImported={jest.fn()} />);
    rerender(<AnalyticsImportModal isOpen onClose={onClose} onImported={jest.fn()} />);
  };
  const expectStart = () => {
    expect(screen.getByRole('dialog', { name: 'Import from YouTube Studio' })).toBeInTheDocument();
    expect(screen.queryByText(FORMATS)).not.toBeInTheDocument();
  };

  it('Escape in the middle: the next opening asks for a file, with no format left', async () => {
    const onClose = jest.fn();
    const { rerender } = open({ onClose });
    await reachDates();
    fireEvent.click(screen.getByRole('radio', { name: /1 234,56/ }));
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    reopen(rerender, onClose);
    expectStart();
    await reachDates();
    screen.getAllByRole('radio').forEach((radio) => expect(radio).not.toBeChecked());
  });

  it('an answer that arrives after closing does not bring the import back', async () => {
    let answer: (value: unknown) => void = () => undefined;
    analyze.mockImplementation(() => new Promise((resolve) => { answer = resolve; }));
    const onClose = jest.fn();
    const { rerender } = open({ onClose });
    chooseFile();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
    reopen(rerender, onClose);
    await act(async () => { answer(analysis()); });
    expectStart();
  });

  it('the close button too', async () => {
    const onClose = jest.fn();
    const { rerender } = open({ onClose });
    await reachDates();
    press('Close');
    expect(onClose).toHaveBeenCalled();
    reopen(rerender, onClose);
    expectStart();
  });
});

describe('the file', () => {
  it.each([
    [new File(['x'], 'table.xlsx'), /not a CSV file/],
    [Object.defineProperty(new File(['x'], 'big.csv'), 'size', { value: 6 * 1024 * 1024 }), /6\.0 MB and the limit is 5 MB/],
  ])('is refused before it is sent when it cannot work', (file, text) => {
    open();
    chooseFile(file as File);
    expect(screen.getByRole('alert')).toHaveTextContent(text);
    expect(analyze).not.toHaveBeenCalled();
  });

  it('says why the server refused it, and takes another one', async () => {
    analyze.mockResolvedValueOnce(analysis({ status: 'rejected', rejectionReason: 'The same video appears twice.' }));
    open();
    chooseFile();
    expect(await screen.findByRole('alert')).toHaveTextContent('The same video appears twice.');
    await reachDates();
  });

  it('says that the import is not available yet, without calling it an error', async () => {
    analyze.mockRejectedValue(new Error('ANALYTICS_IMPORT_UNAVAILABLE'));
    open();
    chooseFile();
    expect(await screen.findByRole('status')).toHaveTextContent('File import isn’t available yet. Connect YouTube to get the same numbers.');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('the columns', () => {
  const unsure = () => analysis({
    needsMapping: true,
    suggestedMapping: { impressions: 1 },
    detectedColumns: [{ header: 'Contenu', index: 0, sampleValues: ['dQw4w9WgXcQ'] }, { header: 'Impressions', index: 1, sampleValues: ['1 200'], suggestedField: 'impressions' }, { header: 'Impressions', index: 2, sampleValues: ['3'], suggestedField: 'impressions' }],
  });

  it('asks only about what was not recognized, and needs the video IDs', async () => {
    analyze.mockResolvedValue(unsure());
    open();
    chooseFile();
    expect(await screen.findByRole('dialog', { name: 'Match the columns' })).toBeInTheDocument();
    const question = screen.getByRole('heading', { name: /Columns to check/ }).closest('section')!;
    // The second "Impressions" is another column: its position tells them apart, not its name.
    expect(within(question).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('1 column recognized')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirm columns' })).toBeDisabled();

    await choose('Contenu', 'Video ID');
    press('Confirm columns');
    answerDates();
    press('Check the file');
    await screen.findByRole('dialog', { name: 'Import these numbers' });
    expect(confirm).toHaveBeenCalledWith('imp_1', {
      mapping: { videoId: 0, impressions: 1, ctrPercent: null, views: null, averageViewDurationSeconds: null, averageViewPercentage: null, subscribersGained: null },
      coverage: { kind: 'lifetime' }, locale: 'fr',
    });
  });
});

describe('the review', () => {
  const reachReview = async () => { await reachDates(); answerDates(); press('Check the file'); await screen.findByRole('dialog', { name: 'Import these numbers' }); };

  it('saves only with the last button, then asks for a new audit', async () => {
    const onImported = jest.fn();
    const onClose = jest.fn();
    open({ onImported, onClose });
    await reachReview();
    expect(screen.getByText('Impressions (whole numbers)')).toBeInTheDocument();
    expect(commit).not.toHaveBeenCalled();
    press('Import 12 videos');
    expect(await screen.findByText('12 videos now have your numbers (Lifetime). Run the audit again to use them.')).toBeInTheDocument();
    expect(commit).toHaveBeenCalledWith('imp_1', 'token-1');
    expect(onImported).not.toHaveBeenCalled();
    press('Run the audit again');
    expect(onImported).toHaveBeenCalledWith(expect.objectContaining({ committed: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows the rows left out and why', async () => {
    confirm.mockResolvedValue(checked({ rejectedRows: 3, rejectionSamples: ['Row 7 has no video ID.', '2 rows: not in channel'] }));
    open();
    await reachReview();
    const skipped = screen.getByText('Rows skipped').closest('details')!;
    expect(within(skipped).getByText('3')).toBeInTheDocument();
    expect(within(skipped).getByText('Row 7 has no video ID.')).toBeInTheDocument();
    expect(within(skipped).getByText('2 rows: not a video of this channel')).toBeInTheDocument();
  });

  it('offers another file when no video matched', async () => {
    confirm.mockResolvedValue(checked({ matchedRows: 0 }));
    open();
    await reachReview();
    expect(screen.getByText(/No row matches a video/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Import/ })).not.toBeInTheDocument();
    press('Choose another file');
    expect(screen.getByRole('dialog', { name: 'Import from YouTube Studio' })).toBeInTheDocument();
  });

  it('never saves without the token of a check', async () => {
    confirm.mockResolvedValue(checked({ validationToken: undefined }));
    open();
    await reachReview();
    press('Import 12 videos');
    expect(await screen.findByRole('alert')).toHaveTextContent('This check has expired. Choose the file again.');
    expect(commit).not.toHaveBeenCalled();
  });

  it('checks again after a correction of the columns', async () => {
    analyze.mockResolvedValue(analysis({ detectedColumns: [{ header: 'Content', index: 0 }, { header: 'Impressions', index: 1 }, { header: 'Views', index: 2 }] }));
    open();
    await reachReview();
    press('Change columns');
    await choose('Views', 'Views');
    press('Confirm columns');
    // The two answers are kept: only the columns changed.
    press('Check the file');
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
    expect(confirm.mock.calls[1][1]).toMatchObject({ mapping: { videoId: 0, impressions: 1, views: 2 }, locale: 'fr' });
  });
});
