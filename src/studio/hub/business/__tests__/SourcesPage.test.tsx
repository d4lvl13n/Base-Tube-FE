import React from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { getBusinessPasses, getBusinessSources } from '../../../../api/creatorBusiness';
import SourcesPage from '../SourcesPage';
import { address, BROKEN, pass, passes, plain, refused, showPage, source, sources } from '../testing/setup';

jest.mock('../../nav', () => ({ PASSES_OPEN: true }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [] }) }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getBusinessSources: jest.fn(), getBusinessPasses: jest.fn() }));
const read = getBusinessSources as jest.Mock;
const readPasses = getBusinessPasses as jest.Mock;

const PATH = '/creator-hub/business/sources';
const show = (at = PATH) => showPage(PATH, <SourcesPage />, at);
const campaign = (name: string | null, paidPurchases: number) => ({ campaign: name, checkoutsStarted: 4, checkoutsPaid: 2, paidPurchases, buyers: 1, money: [{ currency: 'EUR', decimals: 2, proceeds: 1350, amountUnknownPurchases: 0 }], checkoutConversion: 0.5 });

beforeEach(() => {
  jest.clearAllMocks();
  read.mockResolvedValue(sources());
  readPasses.mockResolvedValue(passes(pass()));
});

it('compares the places in counts: who came, who started to pay, who paid', async () => {
  show();
  const row = within(await screen.findByRole('row', { name: /YouTube/ }));
  expect(row.getAllByRole('cell').slice(0, 5).map((cell) => plain(cell.textContent))).toEqual(['40', '6', '2', '3', 'EUR 45.00']);
  expect(screen.getByRole('table')).not.toHaveTextContent('%');
});

it('says that visits were not counted, never 0', async () => {
  read.mockResolvedValue(sources([source({ visits: null, uniqueVisitors: null })], { visitCountingSince: '2026-11-01', visitsCoverWholeRange: false }));
  show();
  expect(await screen.findByRole('row', { name: /YouTube/ })).toHaveTextContent('Not counted');
  expect(screen.getByText('Visits have only been counted since Nov 1, 2026. Earlier days have no visit numbers.')).toBeInTheDocument();
});

it('opens the campaigns of a source, at an address of their own', async () => {
  read.mockResolvedValue(sources([source({ campaigns: [campaign('spring-launch', 2), campaign(null, 1)], campaignsTruncated: true })]));
  show(`${PATH}?period=90d`);
  fireEvent.click(await screen.findByRole('button', { name: 'YouTube' }));
  expect(address()).toBe(`${PATH}?period=90d&open=youtube`);
  const sheet = within(screen.getByRole('dialog', { name: 'Campaigns from YouTube' }));
  expect(sheet.getByText('spring-launch')).toBeInTheDocument();
  expect(sheet.getByText('No campaign name')).toBeInTheDocument();
  expect(sheet.getByText('The 20 campaigns with the most purchases.')).toBeInTheDocument();
  fireEvent.click(sheet.getByRole('button', { name: 'Close' }));
  expect(address()).toBe(`${PATH}?period=90d`);
});

describe('tagged links', () => {
  it('gives one link per place, with the campaign in each', async () => {
    show();
    const link = async (place: string) => (await screen.findByLabelText<HTMLInputElement>(place)).value;
    expect(await link('YouTube video description')).toBe('https://example.com/p/gold?utm_source=youtube&utm_medium=video_description');
    fireEvent.change(screen.getByLabelText('Campaign name'), { target: { value: 'Spring launch!' } });
    expect(await link('Newsletter or email')).toBe('https://example.com/p/gold?utm_source=newsletter&utm_medium=email&utm_campaign=spring-launch');
    expect(screen.getByText('Tag: spring-launch')).toBeInTheDocument();
  });

  it('asks which pass only when several have a page', async () => {
    readPasses.mockResolvedValue(passes(pass(), pass({ passId: 'silver', title: 'Silver pass', status: 'paused', publicUrl: 'https://example.com/p/silver' }), pass({ passId: 'draft', title: 'Draft pass', status: 'draft' })));
    show();
    fireEvent.click(await screen.findByRole('combobox', { name: 'Pass' }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Gold pass', 'Silver pass']);
    fireEvent.click(screen.getByRole('option', { name: 'Silver pass' }));
    expect(screen.getByLabelText<HTMLInputElement>('X post').value).toContain('https://example.com/p/silver?');
  });

  it('leads to the draft to finish when no pass has a page', async () => {
    readPasses.mockResolvedValue(passes(pass({ passId: 'draft', title: 'Draft pass', status: 'draft' })));
    show();
    expect(await screen.findByText('Publish a pass to get its links.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Finish pass' })).toHaveAttribute('href', '/creator-hub/create-content-pass?draft=draft');
  });

  it('does not say "no pass" when the passes could not be read', async () => {
    readPasses.mockRejectedValue(BROKEN);
    show();
    expect(await screen.findByText('Couldn’t load your passes.')).toBeInTheDocument();
    expect(screen.queryByText('Publish a pass to get its links.')).not.toBeInTheDocument();
  });

  it('is brought on screen when the address points to it', async () => {
    const scroll = jest.fn();
    Element.prototype.scrollIntoView = scroll;
    show(`${PATH}#tag-links`);
    await screen.findByLabelText('Campaign name');
    await waitFor(() => expect(scroll).toHaveBeenCalled());
  });
});

it('says that nothing happened in the period, and keeps the links', async () => {
  read.mockResolvedValue(sources([]));
  show();
  expect(await screen.findByText('No visit, checkout or purchase in this period')).toBeInTheDocument();
  expect(await screen.findByLabelText('Campaign name')).toBeInTheDocument();
});

it('never takes a failed request for a period without visitors', async () => {
  read.mockRejectedValue(refused(500, 'SERVER_ERROR'));
  show();
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your sources.');
  expect(screen.queryByText(/No visit/)).not.toBeInTheDocument();
});
