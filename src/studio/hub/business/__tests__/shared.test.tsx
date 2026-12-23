import React from 'react';
import { fireEvent, screen, within } from '@testing-library/react';
import { address, plain, refused, showPage } from '../testing/setup';
import { ChannelFilter, PeriodFilter, SaleBadge, SaleFix, SalesOffNotice, ScopedError } from '../shared';
import { saleState } from '../businessFormat';
import { useBusinessScope } from '../useBusinessScope';

const mockChannels = jest.fn();
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: mockChannels() }) }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness') }));

const BOTH = [{ id: 1, name: 'Base Tube' }, { id: 2, name: 'Second' }];
const PATH = '/creator-hub/business';
const pick = (field: string, option: string | RegExp) => {
  fireEvent.click(screen.getByRole('combobox', { name: field }));
  fireEvent.click(screen.getByRole('option', { name: option }));
};
beforeEach(() => mockChannels.mockReturnValue(BOTH));

describe('ChannelFilter', () => {
  const Filter = ({ api }: { api?: typeof BOTH }) => <ChannelFilter scope={useBusinessScope()} apiChannels={api} />;

  it('writes the channel in the address, and starts the list over', () => {
    showPage(PATH, <Filter />, `${PATH}?page=3&period=90d`);
    pick('Channel', 'Second');
    expect(address()).toBe(`${PATH}?period=90d&channel=2`);
    pick('Channel', 'All channels');
    expect(address()).toBe(`${PATH}?period=90d`);
  });

  it('is not drawn for a creator with one channel', () => {
    showPage(PATH, <Filter api={BOTH.slice(0, 1)} />);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('says that a channel of the address is not known', () => {
    showPage(PATH, <Filter />, `${PATH}?channel=99`);
    expect(screen.getByRole('combobox', { name: 'Channel' })).toHaveTextContent('Unknown channel');
  });
});

describe('PeriodFilter', () => {
  const ALL = { from: '2024-11-12', to: '2026-11-12', days: 731, allTime: true };
  const Filter = ({ all }: { all?: boolean }) => <PeriodFilter scope={useBusinessScope()} range={all ? ALL : undefined} />;

  it('shows the last 30 days, and writes another period in the address', () => {
    showPage(PATH, <Filter />, `${PATH}?channel=2&page=4`);
    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveTextContent('Last 30 days');
    pick('Period', 'Last 90 days');
    expect(address()).toBe(`${PATH}?channel=2&period=90d`);
  });

  it('says since when all time runs', () => {
    showPage(PATH, <Filter all />, `${PATH}?period=all`);
    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveTextContent('All time (since Nov 12, 2024)');
  });

  it('takes two chosen days, and refuses days that make no sense', () => {
    showPage(PATH, <Filter />);
    pick('Period', 'Choose dates');
    const dialog = within(screen.getByRole('dialog', { name: 'Choose dates' }));
    const type = (field: string, value: string) => fireEvent.change(dialog.getByLabelText(field), { target: { value } });
    type('First day', '2026-05-20');
    type('Last day', '2026-05-01');
    fireEvent.click(dialog.getByRole('button', { name: 'Show these days' }));
    expect(dialog.getByRole('alert')).toHaveTextContent('The first day is after the last day.');
    expect(address()).toBe(PATH);
    type('Last day', '2026-05-28');
    fireEvent.click(dialog.getByRole('button', { name: 'Show these days' }));
    expect(address()).toBe(`${PATH}?period=custom&from=2026-05-20&to=2026-05-28`);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveTextContent('May 20, 2026 – May 28, 2026');
  });
});

describe('ScopedError', () => {
  const retry = jest.fn();
  const Failure = ({ error }: { error: unknown }) => <ScopedError error={error} onRetry={retry} scope={useBusinessScope()} what="your customers" />;
  beforeEach(() => retry.mockClear());

  it('names what is missing and tries again', () => {
    showPage(PATH, <Failure error={refused(500, 'SERVER_ERROR')} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load your customers.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalled();
  });

  it('leaves a channel that is not theirs: trying again would not help', () => {
    showPage(PATH, <Failure error={refused(404, 'CHANNEL_NOT_FOUND')} />, `${PATH}?channel=99`);
    expect(screen.getByRole('alert')).toHaveTextContent('This channel isn’t one of yours.');
    fireEvent.click(screen.getByRole('button', { name: 'Show all channels' }));
    expect(address()).toBe(PATH);
    expect(retry).not.toHaveBeenCalled();
  });

  it('leaves days the API refuses', () => {
    showPage(PATH, <Failure error={refused(400, 'INVALID_DATE_RANGE')} />, `${PATH}?period=custom&from=2026-01-01&to=2026-01-02`);
    fireEvent.click(screen.getByRole('button', { name: 'Show the last 30 days' }));
    expect(address()).toBe(`${PATH}?period=30d`);
  });
});

describe('sales', () => {
  const summary = (over: object) => ({ passId: 'gold', channelId: 4, title: 'Gold pass', status: 'on_sale', statusLabel: 'On sale', purchaseBlock: null, salePause: null, ...over }) as unknown as Parameters<typeof saleState>[0];
  const blocked = (code: string, reason: string) => saleState(summary({ purchaseBlock: { canPurchase: false, code, reason } }));

  it('draws nothing for a pass on sale', () => {
    const state = saleState(summary({ purchaseBlock: { canPurchase: true, code: null, reason: null } }));
    showPage(PATH, <div data-testid="here"><SaleBadge state={state} /><SaleFix state={state} /></div>);
    expect(screen.getByTestId('here')).toBeEmptyDOMElement();
  });

  it('says that a pass cannot be bought, and leads to what fixes it', () => {
    const state = blocked('PASS_CHANNEL_NOT_APPROVED', 'Your channel cannot sell passes yet.');
    showPage(PATH, <><SaleBadge state={state} /><SaleFix state={state} /></>);
    expect(plain(screen.getByText(state.label).textContent)).not.toBe('');
    expect(screen.getByRole('link').getAttribute('href')).toContain('#selling-readiness');
  });

  it('gives the server’s reason when sales are off everywhere, in the words of the screens', () => {
    showPage(PATH, <SalesOffNotice reason="Your past sales and buyers stay as they are." />);
    expect(screen.getByText('Your past sales and customers stay as they are.')).toBeInTheDocument();
  });

  it('says that sales are off without a reason too', () => {
    showPage(PATH, <SalesOffNotice reason={null} />);
    expect(screen.getByText('Pass sales are off. Nobody can buy a pass for now.')).toBeInTheDocument();
  });
});
