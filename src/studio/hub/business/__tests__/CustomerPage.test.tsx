import React from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { getBusinessCustomer } from '../../../../api/creatorBusiness';
import type { CustomerPurchase, CustomerRow } from '../../../../types/creatorBusiness';
import CustomerPage from '../CustomerPage';
import { address, customer, customers, figure, plain, refused, showPage } from '../testing/setup';

jest.mock('../../nav', () => ({ PASSES_OPEN: true }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [] }) }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getBusinessCustomer: jest.fn() }));
const read = getBusinessCustomer as jest.Mock;

const LIST = '/creator-hub/business/customers';
const PATH = `${LIST}/c1`;
const show = (at: Parameters<typeof showPage>[2] = PATH) => showPage(`${LIST}/:customerId`, <CustomerPage />, at);
const purchase = (over: Partial<CustomerPurchase> = {}): CustomerPurchase => ({
  purchaseId: 'p1', passId: 'gold', passTitle: 'Gold pass', paidAt: '2026-11-03T10:00:00Z', quantity: 1, rail: 'card', currency: 'EUR', decimals: 2, gross: 1500, platformFee: 150, proceeds: 1350, netReceived: null,
  status: 'claimed', accessState: 'active', refund: null, disputedAt: null, source: { key: 'youtube', label: 'YouTube' }, campaign: null, ...over,
});
const answer = (who: Partial<CustomerRow> = {}, purchases = [purchase()], over: object = {}) => ({
  range: customers().range, customer: customer(who), purchases, purchasesPagination: { page: 1, pageSize: 25, total: purchases.length },
  passes: [{ passId: 'gold', passTitle: 'Gold pass', hasAccess: true, videosOpened: 3, videosInPass: 5, firstOpenedDay: '2026-11-04' }], ...over,
});
const row = async (index = 0) => within((await screen.findAllByRole('row'))[index + 1]);
const text = () => plain(document.body.textContent);

beforeEach(() => { jest.clearAllMocks(); read.mockResolvedValue(answer()); });

it('shows who they are, what they earned the creator, and what they bought', async () => {
  show();
  expect(await screen.findByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument();
  expect((await figure('Your earnings'))[0]).toBe('EUR 27.00');
  expect((await row()).getByRole('link', { name: 'Gold pass' })).toHaveAttribute('href', '/creator-hub/passes/gold');
  expect(text()).toContain('EUR 13.50');
  expect(screen.queryByText('Has access')).not.toBeInTheDocument();
});

it('goes back to the very list they came from', async () => {
  show({ pathname: PATH, search: '?channel=2', state: { back: `${LIST}?channel=2&q=ada&page=3` } });
  expect(screen.getByRole('link', { name: 'Customers' })).toHaveAttribute('href', `${LIST}?channel=2&q=ada&page=3`);
});

it('goes back to the list of the same channel and period from a shared address', () => {
  show(`${PATH}?period=90d&channel=2&page=2`);
  expect(screen.getByRole('link', { name: 'Customers' })).toHaveAttribute('href', `${LIST}?period=90d&channel=2`);
});

describe('contact', () => {
  it('gives the address to copy, and when they agreed', async () => {
    show();
    expect(await screen.findByDisplayValue('ada@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy/ })).toBeInTheDocument();
    expect(text()).toContain('You may email this customer. They agreed at checkout on Nov 1, 2026.');
  });

  it('does not offer to copy the address of someone who did not agree', async () => {
    read.mockResolvedValue(answer({ canContact: false, canContactSince: null }));
    show();
    expect(await screen.findByText('ada@example.com')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Copy/ })).not.toBeInTheDocument();
    expect(text()).toContain('You may not email this customer.');
  });

  it('says why an address is hidden', async () => {
    read.mockResolvedValue(answer({ email: null, emailHidden: 'bought_before_disclosure', canContact: false, canContactSince: null }));
    show();
    expect(await screen.findByText('Email hidden: bought before customers were told their email is shared with you')).toBeInTheDocument();
  });

  it('says that a customer deleted their account, and nothing else about the person', async () => {
    read.mockResolvedValue(answer({ displayName: 'Deleted account', accountDeleted: true, email: null, emailHidden: 'account_deleted', canContact: false, canContactSince: null, accessState: 'none', passesHeld: 0 }));
    show();
    expect(await screen.findByRole('heading', { name: /Deleted account/ })).toBeInTheDocument();
    expect(text()).toContain('This customer deleted their account. Their purchase stays in your numbers, without their name or email.');
    expect(text()).not.toContain('You may not email');
    expect(text()).not.toContain('What they opened');
  });
});

it('says how much of a pass they opened and the first day, never a time or how long', async () => {
  show();
  const opened = await screen.findByRole('link', { name: /Opened 3 of 5 videos/ });
  expect(opened).toHaveTextContent('First opened Nov 4, 2026');
  expect(opened).not.toHaveTextContent(/\d:\d\d|min|%/);
});

describe('a purchase that did not stand', () => {
  it('takes a refund out of the earnings, and says so', async () => {
    read.mockResolvedValue(answer({ accessState: 'refunded', passesHeld: 0 }, [purchase({ accessState: 'refunded', refund: { refundedAt: '2026-11-05T10:00:00Z', amountReturned: 1500, accessRemoved: true } })]));
    show();
    const line = (await screen.findAllByRole('row'))[1];
    expect(plain(line.textContent)).toContain('Refunded on Nov 5, 2026, EUR 15.00 returned');
    expect(line).toHaveTextContent('Access removed');
    expect(line).toHaveTextContent('EUR 13.50, not counted');
  });

  it('does not make up an amount that was not recorded', async () => {
    read.mockResolvedValue(answer({}, [purchase({ proceeds: null, refund: { refundedAt: null, amountReturned: null, accessRemoved: false } })]));
    show();
    const line = (await screen.findAllByRole('row'))[1];
    expect(line).toHaveTextContent('Refunded, amount not recorded');
    expect(line).toHaveTextContent('Access kept');
    expect(line).toHaveTextContent('Amount not recorded');
    expect(line).not.toHaveTextContent('0.00');
  });

  it('says that a bank disputed it', async () => {
    read.mockResolvedValue(answer({}, [purchase({ accessState: 'disputed', disputedAt: '2026-11-06T10:00:00Z' })]));
    show();
    expect((await screen.findAllByRole('row'))[1]).toHaveTextContent('Disputed by the bank on Nov 6, 2026');
  });
});

it('turns the pages of a long history', async () => {
  read.mockResolvedValue(answer({}, [purchase()], { purchasesPagination: { page: 1, pageSize: 25, total: 40 } }));
  show(`${PATH}?channel=2`);
  fireEvent.click(await screen.findByRole('button', { name: 'Next page' }));
  expect(address()).toBe(`${PATH}?channel=2&page=2`);
  await waitFor(() => expect(read).toHaveBeenLastCalledWith('c1', expect.objectContaining({ page: 2, channelId: 2 })));
});

describe('no customer', () => {
  it('says that they bought nothing, and leads to the customers', async () => {
    read.mockRejectedValue(refused(404, 'CUSTOMER_NOT_FOUND'));
    show();
    expect(await screen.findByRole('heading', { name: 'This person has not bought anything from you' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all customers' })).toHaveAttribute('href', LIST);
  });

  it('looks on every channel when one is chosen', async () => {
    read.mockRejectedValueOnce(refused(404, 'CUSTOMER_NOT_FOUND'));
    show(`${PATH}?channel=2`);
    expect(await screen.findByRole('heading', { name: 'This person has not bought anything on this channel' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all channels' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeInTheDocument();
  });

  it('never takes a failed request for a person who bought nothing', async () => {
    read.mockRejectedValue(refused(500, 'SERVER_ERROR'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this customer.');
    expect(text()).not.toContain('has not bought anything');
  });
});
