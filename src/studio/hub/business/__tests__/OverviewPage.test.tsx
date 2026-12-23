import React from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { getBusinessOverview, getBusinessPasses, getBusinessSources, getSellingReadiness, requestPassSalesReview } from '../../../../api/creatorBusiness';
import { passApi } from '../../../../api/pass';
import { youtubeAuthApi } from '../../../../api/youtubeAuth';
import OverviewPage from '../OverviewPage';
import { address, BROKEN, channelSteps, figure, money, NOTHING, overview, pass, passes, plain, readiness, refused, showPage, source, sources, step, totals } from '../testing/setup';

let mockOpen = true;
jest.mock('../../nav', () => ({ get PASSES_OPEN() { return mockOpen; } }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [] }) }));
jest.mock('../../../../api/pass', () => ({ passApi: { getStripeConnectStatus: jest.fn(), startStripeConnectOnboarding: jest.fn(), updateDraftPass: jest.fn() } }));
jest.mock('../../../../api/youtubeAuth', () => ({ youtubeAuthApi: { startOAuth: jest.fn() } }));
jest.mock('../../../../api/creatorBusiness', () => ({
  ...jest.requireActual('../../../../api/creatorBusiness'),
  getBusinessOverview: jest.fn(), getBusinessPasses: jest.fn(), getBusinessSources: jest.fn(), getSellingReadiness: jest.fn(), requestPassSalesReview: jest.fn(),
}));
const api = { overview: getBusinessOverview as jest.Mock, passes: getBusinessPasses as jest.Mock, sources: getBusinessSources as jest.Mock, readiness: getSellingReadiness as jest.Mock };

const PATH = '/creator-hub/business';
const show = (at = PATH) => showPage(PATH, <OverviewPage />, at);
const text = () => plain(document.body.textContent);

beforeEach(() => {
  jest.clearAllMocks();
  mockOpen = true;
  api.overview.mockResolvedValue(overview());
  api.passes.mockResolvedValue(passes(pass()));
  api.sources.mockResolvedValue(sources());
  api.readiness.mockResolvedValue(readiness());
  (passApi.getStripeConnectStatus as jest.Mock).mockResolvedValue({ accountId: null, ready: false });
});

describe('earnings', () => {
  it('leads with what passes earned, next to the days before, never a percentage', async () => {
    show();
    expect(await figure('Your earnings')).toEqual(['EUR 45.00', 'EUR 10.00 in the previous 30 days']);
    expect(await figure('Purchases')).toEqual(['4', '2 in the previous 30 days']);
    expect(await figure('Customers')).toEqual(['3', '2 new, 1 returning']);
    expect(text()).not.toMatch(/%|NaN|Infinity/);
  });

  it('never adds two currencies together', async () => {
    api.overview.mockResolvedValue(overview({ totals: totals({ money: [money(), money({ currency: 'USDC', decimals: 6, proceeds: 12_500_000 })] }) }));
    show();
    expect((await figure('Your earnings in EUR'))[0]).toBe('EUR 45.00');
    expect((await figure('Your earnings in USDC'))[0]).toBe('USDC 12.50');
  });

  it('says what refunds and disputes took back, and what was not recorded', async () => {
    const line = money({ amountUnknownPurchases: 2, refunds: { ...money().refunds, count: 1, amountReturned: 900 }, disputes: { count: 1, gross: 700, amountUnknownCount: 0 } });
    api.overview.mockResolvedValue(overview({ totals: totals({ money: [line] }) }));
    show();
    await figure('Your earnings');
    expect(text()).toContain('1 refund, EUR 9.00 returned');
    expect(text()).toContain('1 purchase disputed by the bank, EUR 7.00');
    expect(text()).toContain('2 older purchases have no recorded amount');
  });

  it('does not show 0 for purchases whose amount was not recorded', async () => {
    api.overview.mockResolvedValue(overview({ totals: totals({ money: [money({ proceeds: 0, gross: 0, amountUnknownPurchases: 4 })] }) }));
    show();
    expect((await figure('Your earnings'))[0]).toBe('Amount not recorded');
  });

  it('compares all time with nothing', async () => {
    api.overview.mockResolvedValue(overview({ previous: null }));
    show(`${PATH}?period=all`);
    expect(await figure('Your earnings')).toEqual(['EUR 45.00', '']);
    expect(api.overview).toHaveBeenCalledWith(expect.objectContaining({ range: 'all' }));
  });

  it('never shows a failed request as 0, and asks again', async () => {
    api.overview.mockRejectedValueOnce(refused(500, 'SERVER_ERROR'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your business numbers.');
    expect(screen.queryByRole('term')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect((await figure('Your earnings'))[0]).toBe('EUR 45.00');
  });
});

describe('what to do next', () => {
  it('before the first pass, only offers to create one', async () => {
    api.overview.mockResolvedValue(overview({ scope: { ...overview().scope, passCount: 0 }, totals: NOTHING }));
    api.readiness.mockResolvedValue(readiness([]));
    show();
    expect(await screen.findByRole('link', { name: 'Create pass' })).toHaveAttribute('href', '/creator-hub/create-content-pass');
    expect(screen.queryByRole('term')).not.toBeInTheDocument();
  });

  it('without a sale, gives the link of the pass on sale', async () => {
    api.overview.mockResolvedValue(overview({ totals: NOTHING, previous: null }));
    show();
    expect(await screen.findByDisplayValue('https://example.com/p/gold')).toBeInTheDocument();
    expect((await figure('Your earnings'))[0]).toBe('No sales in this period');
    expect(screen.getByRole('link', { name: 'Tag your links' })).toHaveAttribute('href', `${PATH}/sources#tag-links`);
  });

  it('leads to the customers who never opened their pass, all of them', async () => {
    show(`${PATH}?period=7d&channel=2`);
    expect(await screen.findByRole('link', { name: 'See who' })).toHaveAttribute('href', `${PATH}/customers?period=all&channel=2&opened=never`);
  });

  it('says so when sales are off everywhere, and does not call the creator ready', async () => {
    api.overview.mockResolvedValue(overview({ salesEnabled: false, salesDisabledReason: 'CONTENT_PASSES_ENABLED is not true.' }));
    api.readiness.mockResolvedValue(readiness(undefined, { salesEnabled: false }));
    show();
    expect(await screen.findByText('Pass sales are off. Nobody can buy a pass for now.')).toBeInTheDocument();
    await waitFor(() => expect(api.readiness).toHaveBeenCalled());
    expect(screen.queryByText('Ready to sell')).not.toBeInTheDocument();
  });
});

describe('selling readiness', () => {
  const connect = step({ key: 'youtube', state: 'todo', title: 'YouTube channel connected', detail: 'Connect the YouTube channel your videos are on.', action: { kind: 'connect_youtube', label: 'Connect YouTube', href: null, api: null } });

  it('counts the steps done, and opens YouTube for the one to do', async () => {
    api.readiness.mockResolvedValue(readiness([channelSteps([step(), connect])]));
    (youtubeAuthApi.startOAuth as jest.Mock).mockRejectedValue(BROKEN);
    show();
    expect(await screen.findByText('1 of 2 done')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Connect YouTube' }));
    expect(await screen.findByText('Couldn’t open YouTube. Try again in a moment.')).toBeInTheDocument();
    expect(youtubeAuthApi.startOAuth).toHaveBeenCalledWith('business');
  });

  it('shrinks to one line once the channel can sell, with its steps behind it', async () => {
    show();
    const line = await screen.findByText('Ready to sell');
    expect(screen.getByText('Channel active')).not.toBeVisible();
    fireEvent.click(line);
    expect(screen.getByText('Channel active')).toBeVisible();
  });

  it('gives BaseTube’s reason, and asks it to look again', async () => {
    const stopped = step({ key: 'approval', state: 'basetube', title: 'Approved for pass sales', detail: 'BaseTube stopped pass sales on this channel.', basetubeReason: 'Videos of another channel', action: { kind: 'request_review', label: 'Request review', href: null, api: null } });
    api.readiness.mockResolvedValue(readiness([channelSteps([stopped])]));
    (requestPassSalesReview as jest.Mock).mockResolvedValue({ message: 'Your request was sent.' });
    show();
    expect(await screen.findByText('Base.Tube’s reason: “Videos of another channel”')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Request review' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Request review' }));
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: ' They are gone. ' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Send request' }));
    await waitFor(() => expect(requestPassSalesReview).toHaveBeenCalledWith(1, 'They are gone.'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('confirms how a pass pays before it is saved, because it is final', async () => {
    const choose = step({ key: 'payout_method', state: 'todo', title: 'How you are paid', detail: 'Choose.', passes: [{ passId: 'gold', title: 'Gold pass' }], action: { kind: 'choose_payout', label: 'Choose how you are paid', href: null, api: null } });
    api.readiness.mockResolvedValue(readiness([channelSteps([choose])]));
    const save = passApi.updateDraftPass as jest.Mock;
    save.mockRejectedValueOnce(new Error('This pass already has a payout method.')).mockResolvedValue({});
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'In USDC, to your wallet, for Gold pass' }));
    expect(save).not.toHaveBeenCalled();
    const dialog = within(screen.getByRole('dialog', { name: 'Get paid in USDC for “Gold pass”?' }));
    expect(dialog.getByText(/This choice is final for this pass/)).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: 'Get paid in USDC' }));
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('button', { name: 'Get paid in USDC' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(save).toHaveBeenLastCalledWith('gold', { creator_settlement_preference: 'crypto' });
  });

  it('says when it cannot be read, and leaves the numbers alone', async () => {
    api.readiness.mockRejectedValue(new Error('boom'));
    show();
    expect(await screen.findByText('Couldn’t load what your channel needs before it can sell.')).toBeInTheDocument();
    expect((await figure('Your earnings'))[0]).toBe('EUR 45.00');
  });

  it('keeps on the page why YouTube could not be connected, and cleans the address', async () => {
    show(`${PATH}?period=90d&ytError=channel_owned`);
    expect(await screen.findByText('This YouTube channel is already linked to another Base.Tube account.')).toBeInTheDocument();
    await waitFor(() => expect(address()).toBe(`${PATH}?period=90d`));
  });

  it('is brought on screen when the address points to it', async () => {
    const scroll = jest.fn();
    Element.prototype.scrollIntoView = scroll;
    show(`${PATH}#selling-readiness`);
    await screen.findByText('Ready to sell');
    expect(screen.getByText('Channel active')).toBeVisible();
    expect(scroll).toHaveBeenCalled();
  });
});

describe('the best of the period', () => {
  it('lists passes and sources that sold, best first', async () => {
    api.passes.mockResolvedValue(passes(pass(), pass({ passId: 'silver', title: 'Silver pass', totals: totals({ purchases: 9 }) }), pass({ passId: 'new', title: 'New pass', totals: NOTHING })));
    api.sources.mockResolvedValue(sources([source(), source({ key: 'x', label: 'X', paidPurchases: 0 })]));
    show(`${PATH}?period=90d`);
    const list = within(await screen.findByRole('table', { name: 'Top passes' }));
    await list.findByText('Silver pass');
    expect(list.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(['/creator-hub/passes/silver?period=90d', '/creator-hub/passes/gold?period=90d']);
    const from = within(screen.getByRole('table', { name: 'Top sources' }));
    expect((await from.findAllByRole('link')).map((link) => link.getAttribute('href'))).toEqual([`${PATH}/sources?period=90d&open=youtube`]);
  });

  it('keeps the page when one list cannot be read', async () => {
    api.sources.mockRejectedValue(new Error('boom'));
    show();
    expect(await screen.findByText('Couldn’t load your sources.')).toBeInTheDocument();
    expect((await figure('Your earnings'))[0]).toBe('EUR 45.00');
  });

  it('says that visits were not counted, never 0', async () => {
    api.overview.mockResolvedValue(overview({ funnel: { ...overview().funnel, visits: null, uniqueVisitors: null, visitCountingSince: null, visitsCoverWholeRange: false } }));
    show();
    const steps = within(await screen.findByRole('list', { name: 'From visit to purchase' }));
    expect(steps.getAllByText('Not counted yet').length).toBeGreaterThan(0);
    expect(screen.getByText('Visits to your pass pages are not counted yet.')).toBeInTheDocument();
  });
});

it('asks for nothing while passes are not open', () => {
  mockOpen = false;
  show();
  expect(screen.getByText('Passes are not open yet')).toBeInTheDocument();
  expect(api.overview).not.toHaveBeenCalled();
  expect(api.passes).not.toHaveBeenCalled();
});
