import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { exportBusinessCustomers, getBusinessCustomers, getBusinessPasses } from '../../../../api/creatorBusiness';
import { toast } from '../../../ui';
import CustomersPage from '../CustomersPage';
import { address, BROKEN, customer, customers, pass, passes, plain, refused, showPage } from '../testing/setup';

jest.mock('../../nav', () => ({ PASSES_OPEN: true }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [] }) }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getBusinessCustomers: jest.fn(), getBusinessPasses: jest.fn(), exportBusinessCustomers: jest.fn() }));
const list = getBusinessCustomers as jest.Mock;
const exported = exportBusinessCustomers as jest.Mock;

const PATH = '/creator-hub/business/customers';
const show = (at = PATH) => showPage(PATH, <CustomersPage />, at);
const rows = async () => (await screen.findAllByRole('row')).slice(1).map((row) => plain(row.textContent));
const pick = (field: string, option: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: field }));
  fireEvent.click(screen.getByRole('option', { name: option }));
};
const asked = () => list.mock.calls[list.mock.calls.length - 1][0];

beforeAll(() => {
  URL.createObjectURL = jest.fn(() => 'blob:file');
  URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
});
beforeEach(() => {
  jest.clearAllMocks();
  list.mockResolvedValue(customers());
  (getBusinessPasses as jest.Mock).mockResolvedValue(passes(pass({ passId: '3fa9c1aa-0000-4000-8000-000000000001' })));
});

it('lists each customer with what they hold and earned, and opens their page', async () => {
  show(`${PATH}?period=90d`);
  const link = await screen.findByRole('link', { name: /Ada Lovelace/ });
  expect(link).toHaveAttribute('href', `${PATH}/c1?period=90d`);
  const [row] = await rows();
  expect(row).toContain('ada@example.com');
  expect(row).toContain('2 passes');
  expect(row).toContain('EUR 27.00');
});

it('never shows an email that is not shared, nor 0 for an amount nobody recorded', async () => {
  list.mockResolvedValue(customers([customer({ email: null, emailHidden: 'bought_before_disclosure', paidToYou: [{ currency: 'EUR', decimals: 2, amount: 0, amountUnknownPurchases: 1 }] }), customer({ customerId: 'c2', displayName: 'Grace', paidToYou: [] })]));
  show();
  await screen.findByRole('link', { name: /Grace/ });
  const [first, second] = await rows();
  expect(first).toContain('Email hidden');
  expect(first).toContain('1 purchase without an amount');
  expect(first).not.toContain('0.00');
  expect(second).toContain('Nothing paid');
});

it('searches once the typing pauses, from the first page', async () => {
  show(`${PATH}?page=3`);
  await screen.findByRole('link', { name: /Ada/ });
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search by name or email' }), { target: { value: ' ada ' } });
  await waitFor(() => expect(address()).toBe(`${PATH}?q=ada`));
  await waitFor(() => expect(asked()).toMatchObject({ search: 'ada', page: 1 }));
});

it('keeps every filter in the address, and clears them together', async () => {
  show(`${PATH}?period=90d&channel=2`);
  await screen.findByRole('link', { name: /Ada/ });
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  pick('Email', 'You may email them');
  pick('Opened', 'Never opened their pass');
  expect(address()).toBe(`${PATH}?period=90d&channel=2&contact=yes&opened=never`);
  await waitFor(() => expect(asked()).toMatchObject({ canContact: true, opened: 'never', channelId: 2 }));
  fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(address()).toBe(`${PATH}?period=90d&channel=2`);
});

it('reads a shared address: filters, order and page', async () => {
  show(`${PATH}?access=refunded&source=youtube&buyer=returning&sort=total_paid&dir=asc&cur=USDC&page=2&size=50`);
  await screen.findByRole('link', { name: /Ada/ });
  expect(asked()).toMatchObject({ access: 'refunded', source: 'youtube', buyerType: 'returning', sort: 'total_paid', dir: 'asc', sortCurrency: 'USDC', page: 2, pageSize: 50 });
  expect(screen.getByRole('button', { name: 'Filters (3)' })).toBeInTheDocument();
});

it('sorts from a column, then the other way', async () => {
  show();
  await screen.findByRole('link', { name: /Ada/ });
  fireEvent.click(screen.getByRole('button', { name: 'Your earnings' }));
  expect(address()).toBe(`${PATH}?sort=total_paid&dir=desc`);
  await waitFor(() => expect(screen.getByRole('columnheader', { name: 'Your earnings' })).toHaveAttribute('aria-sort', 'descending'));
  fireEvent.click(screen.getByRole('button', { name: 'Your earnings' }));
  expect(address()).toBe(`${PATH}?sort=total_paid&dir=asc`);
});

it('asks which currency to sort by only when customers paid in several', async () => {
  const both = customer({ paidToYou: [{ currency: 'EUR', decimals: 2, amount: 900, amountUnknownPurchases: 0 }, { currency: 'USDC', decimals: 6, amount: 5_000_000, amountUnknownPurchases: 0 }] });
  list.mockResolvedValue(customers([both]));
  show(`${PATH}?sort=total_paid&dir=desc`);
  await screen.findByRole('link', { name: /Ada/ });
  pick('Currency to sort by', 'In USDC');
  expect(address()).toBe(`${PATH}?sort=total_paid&dir=desc&cur=USDC`);
});

it('turns the pages', async () => {
  list.mockResolvedValue(customers(undefined, { pagination: { page: 1, pageSize: 25, total: 60 } }));
  show();
  expect(await screen.findByText('1–25 of 60')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
  expect(address()).toBe(`${PATH}?page=2`);
  pick('Rows per page', '50 per page');
  expect(address()).toBe(`${PATH}?size=50`);
});

describe('nobody to show', () => {
  it('says that nobody matches, and clears the search and the filters', async () => {
    list.mockResolvedValue(customers([]));
    show(`${PATH}?q=zoe&access=refunded&period=7d`);
    expect(await screen.findByText('Nobody matches')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(address()).toBe(`${PATH}?period=7d`);
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('offers all time when nobody bought in the period', async () => {
    list.mockResolvedValue(customers([]));
    show();
    expect(await screen.findByText('Nobody bought a pass in this period')).toBeInTheDocument();
    expect(await screen.findByDisplayValue('https://example.com/p/gold')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all time' }));
    expect(address()).toBe(`${PATH}?period=all`);
  });

  it('offers to create a pass when there is none, without tools for a list that cannot exist', async () => {
    list.mockResolvedValue(customers([], { scope: { ...customers().scope, passCount: 0 } }));
    show();
    expect(await screen.findByRole('link', { name: 'Create pass' })).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
  });

  it('never takes a failed request for an empty list', async () => {
    list.mockRejectedValue(refused(500, 'SERVER_ERROR'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your customers.');
    expect(screen.queryByText(/Nobody/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });
});

describe('export', () => {
  const file = (over: object = {}) => ({ blob: new Blob(['x']), filename: 'customers.csv', total: 1, rows: 1, truncated: false, ...over });
  const run = async () => {
    show(`${PATH}?contact=yes&page=2`);
    await screen.findByRole('link', { name: /Ada/ });
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    await waitFor(() => expect(exported).toHaveBeenCalled());
  };

  it('writes every customer of the filters, not only the page on screen', async () => {
    const news = jest.spyOn(toast, 'success');
    exported.mockResolvedValue(file());
    await run();
    const [params] = exported.mock.calls[0];
    expect(params).toMatchObject({ canContact: true });
    expect(params).not.toHaveProperty('page');
    expect(params).not.toHaveProperty('pageSize');
    await waitFor(() => expect(news).toHaveBeenCalledWith('Downloaded customers.csv with 1 customer'));
  });

  it('keeps on the page that a file was cut', async () => {
    exported.mockResolvedValue(file({ truncated: true, rows: 10000, total: 12500 }));
    await run();
    expect(await screen.findByText('customers.csv holds the first 10,000 of 12,500 customers.')).toBeInTheDocument();
    expect(screen.getByText(/An export stops at 10,000/)).toBeInTheDocument();
  });

  it('says that a file could not be made', async () => {
    exported.mockRejectedValue(BROKEN);
    await run();
    expect(await screen.findByText('Couldn’t make the export. Try again in a moment.')).toBeInTheDocument();
  });
});
