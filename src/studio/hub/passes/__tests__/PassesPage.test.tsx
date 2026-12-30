import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { deleteDraftPass, getBusinessPasses, pausePassSale, resumePassSale } from '../../../../api/creatorBusiness';
import { passApi } from '../../../../api/pass';
import { TooltipProvider } from '../../../ui';
import PassesPage from '../PassesPage';

let mockOpen = true;
const mockChannels = jest.fn();
jest.mock('../../nav', () => ({ get PASSES_OPEN() { return mockOpen; } }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: mockChannels() }) }));
jest.mock('../../../../api/pass', () => ({ passApi: { getCreatorPasses: jest.fn(), getStripeConnectStatus: jest.fn() } }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), deleteDraftPass: jest.fn(), getBusinessPasses: jest.fn(), pausePassSale: jest.fn(), resumePassSale: jest.fn() }));

const pass = (id: string, title: string, over: object = {}) => ({ id, title, slug: id, description: '', price_cents: 1500, currency: 'EUR', supply_cap: 200, sold_count: 23, publish_status: 'published', can_purchase: true, videos: [], ...over });
const line = (currency: string, proceeds: number, over: object = {}) => ({ currency, decimals: currency === 'USDC' ? 6 : 2, purchases: 3, units: 3, proceeds, amountUnknownPurchases: 0, ...over });
const summary = (passId: string, title: string, over: object = {}) => ({
  passId, title, channelId: 1, status: 'on_sale', statusLabel: 'On sale', publicUrl: `/p/${passId}`, price: { amount: 1500, currency: 'EUR', decimals: 2 },
  purchaseBlock: { canPurchase: true, code: null, reason: null }, salePause: null, totals: { purchases: 3, money: [line('EUR', 4050)] }, ...over,
});
const PAUSED = { status: 'paused', statusLabel: 'Sales paused', purchaseBlock: { canPurchase: false, code: 'PASS_SALE_INACTIVE', reason: 'You paused the sales of this pass.' }, salePause: { by: 'you', at: null, reason: null, canResume: true } };
const business = (items: object[], over: object = {}) => ({ items, pagination: { page: 1, pageSize: 100, total: items.length }, salesEnabled: true, salesDisabledReason: null, ...over });

const PASSES = [pass('gold', 'Gold pass'), pass('atlas', 'Atlas pass', { sold_count: 90 }), pass('sketch', 'Sketch', { publish_status: 'draft', sold_count: 0 })];
const SALES = [
  summary('gold', 'Gold pass', { totals: { purchases: 6, money: [line('EUR', 4050), line('USDC', 12_500_000)] } }),
  summary('atlas', 'Atlas pass', { channelId: 2, ...PAUSED }),
  summary('sketch', 'Sketch', { status: 'draft', statusLabel: 'Draft', purchaseBlock: { canPurchase: false, code: 'PASS_NOT_PUBLISHED', reason: null }, totals: { purchases: 0, money: [] } }),
];

let client: QueryClient;
const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };
const show = (path = '/creator-hub/passes') => render(
  <QueryClientProvider client={client}>
    <TooltipProvider>
      <MemoryRouter initialEntries={[path]}>
        <Address />
        <Routes><Route path="/creator-hub/passes" element={<PassesPage />} /><Route path="*" element={<p>another page</p>} /></Routes>
      </MemoryRouter>
    </TooltipProvider>
  </QueryClientProvider>,
);
const address = () => screen.getByTestId('address').textContent;
const plain = (text: string | null) => (text ?? '').replace(/\u00a0/g, ' ');
const row = (name: RegExp) => screen.findByRole('row', { name });
const names = () => within(screen.getByRole('table')).getAllByRole('link').map((link) => link.textContent);
const choose = async (title: string, action: string) => {
  fireEvent.keyDown(screen.getByRole('button', { name: `Actions for ${title}` }), { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
};

beforeEach(() => {
  jest.clearAllMocks();
  mockOpen = true;
  mockChannels.mockReturnValue([{ id: 1, name: 'Base Tube' }, { id: 2, name: 'Side Project' }]);
  (passApi.getCreatorPasses as jest.Mock).mockResolvedValue(PASSES);
  (passApi.getStripeConnectStatus as jest.Mock).mockResolvedValue({ accountId: 'a', ready: true });
  (getBusinessPasses as jest.Mock).mockImplementation(({ channelId }) => Promise.resolve(business(SALES.filter((item) => !channelId || item.channelId === channelId))));
  client = new QueryClient();
  // Failures are shown at once: the requests' own retries would take seconds.
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

it('says what each pass sold and earned, each currency on its own', async () => {
  show();
  await waitFor(async () => expect(plain((await row(/Gold pass/)).textContent)).toContain('EUR 40.50USDC 12.50'));
  const gold = plain((await row(/Gold pass/)).textContent);
  expect(gold).toContain('EUR 15.00');
  expect(gold).toContain('23 of 200');
  expect(gold).not.toContain('On sale');
  expect((await row(/Atlas pass/)).textContent).toContain('Sales paused');
  // A draft was never sold: nothing is said about its earnings.
  expect((await row(/Sketch/)).textContent).not.toMatch(/Nothing paid|Not loaded/);
});

it('opens a pass on its page, and a draft where it is finished', async () => {
  show('/creator-hub/passes?channel=1');
  expect(await screen.findByRole('link', { name: /Gold pass/ })).toHaveAttribute('href', '/creator-hub/passes/gold?channel=1');
  expect(screen.getByRole('link', { name: /Sketch/ })).toHaveAttribute('href', '/creator-hub/create-content-pass?draft=sketch');
});

it('deletes a draft once confirmed, and only offers it for a draft', async () => {
  (deleteDraftPass as jest.Mock).mockImplementation(async () => { (passApi.getCreatorPasses as jest.Mock).mockResolvedValue(PASSES.slice(0, 2)); });
  show();
  await row(/Sketch/);
  fireEvent.keyDown(screen.getByRole('button', { name: 'Actions for Gold pass' }), { key: 'Enter' });
  await screen.findByRole('menuitem', { name: 'View sale page' });
  expect(screen.queryByRole('menuitem', { name: 'Delete draft' })).not.toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' });
  await choose('Sketch', 'Delete draft');
  expect(deleteDraftPass).not.toHaveBeenCalled();
  fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete draft' }));
  await waitFor(() => expect(names()).toHaveLength(2));
  expect((deleteDraftPass as jest.Mock).mock.calls[0][0]).toBe('sketch');
});

it('filters, searches and sorts in the address', async () => {
  show('/creator-hub/passes?filter=drafts');
  await screen.findByRole('link', { name: /Sketch/ });
  expect(names()).toHaveLength(1);
  fireEvent.click(screen.getByRole('radio', { name: 'All' }));
  await waitFor(() => expect(names()).toHaveLength(3));
  fireEvent.click(screen.getByRole('button', { name: 'Sold' }));
  await waitFor(() => expect(names()[0]).toMatch(/Atlas/));
  expect(address()).toBe('/creator-hub/passes?sort=sold');
  fireEvent.click(screen.getByRole('button', { name: 'Pass' }));
  await waitFor(() => expect(screen.getByRole('columnheader', { name: 'Pass' })).toHaveAttribute('aria-sort', 'ascending'));
  expect(names().map((name) => name!.slice(0, 5))).toEqual(['Atlas', 'Gold ', 'Sketc']);
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search passes' }), { target: { value: 'nothing like it' } });
  expect(await screen.findByRole('heading', { name: 'No pass matches' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Show all passes' }));
  await waitFor(() => expect(names()).toHaveLength(3));
});

it('shows the passes of the chosen channel', async () => {
  show('/creator-hub/passes?channel=2');
  await screen.findByRole('link', { name: /Atlas pass/ });
  expect(names()).toHaveLength(1);
});

it('never shows an empty channel when the figures could not be read', async () => {
  (getBusinessPasses as jest.Mock).mockRejectedValue(new Error('boom'));
  show('/creator-hub/passes?channel=2');
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your passes.');
  expect(screen.queryByText('No passes on this channel')).not.toBeInTheDocument();
});

it('keeps the list when only the figures fail, and never writes 0 for them', async () => {
  (getBusinessPasses as jest.Mock).mockRejectedValue(new Error('boom'));
  show();
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load what your passes earned.');
  expect((await row(/Gold pass/)).textContent).toContain('Not loaded');
});

it('says that an amount was not recorded instead of 0', async () => {
  (getBusinessPasses as jest.Mock).mockResolvedValue(business([summary('gold', 'Gold pass', { totals: { purchases: 2, money: [line('EUR', 0, { amountUnknownPurchases: 2 })] } })]));
  show();
  await waitFor(async () => expect((await row(/Gold pass/)).textContent).toContain('2 purchases without an amount'));
});

it('says the list failed, and loads it again', async () => {
  (passApi.getCreatorPasses as jest.Mock).mockRejectedValueOnce(new Error('boom'));
  show();
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your passes.');
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByRole('link', { name: /Gold pass/ })).toBeInTheDocument();
});

it('offers one way to create a pass, also when there is none', async () => {
  (passApi.getCreatorPasses as jest.Mock).mockResolvedValue([]);
  show();
  expect(await screen.findByRole('heading', { name: 'No passes yet' })).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: 'Create pass' })).toHaveLength(1);
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
});

it('says that sales are off everywhere', async () => {
  (getBusinessPasses as jest.Mock).mockResolvedValue(business(SALES, { salesEnabled: false, salesDisabledReason: 'CONTENT_PASSES_ENABLED is not true.' }));
  show();
  expect(await screen.findByText('Pass sales are off. Nobody can buy a pass for now.')).toBeInTheDocument();
});

it('asks nothing about sales where passes are closed', async () => {
  mockOpen = false;
  (passApi.getCreatorPasses as jest.Mock).mockResolvedValue([]);
  show();
  expect(await screen.findByRole('heading', { name: 'Passes aren’t open yet' })).toBeInTheDocument();
  expect(getBusinessPasses).not.toHaveBeenCalled();
  expect(screen.queryByRole('link', { name: 'Create pass' })).not.toBeInTheDocument();
});

it('pauses sales after saying what happens, without opening the pass', async () => {
  (pausePassSale as jest.Mock).mockResolvedValue({ pass: summary('gold', 'Gold pass', PAUSED), unchanged: false, message: 'Sales paused.' });
  show();
  await waitFor(async () => expect((await row(/Gold pass/)).textContent).toContain('EUR'));
  await choose('Gold pass', 'Pause sales');
  const dialog = await screen.findByRole('dialog', { name: 'Pause sales of “Gold pass”?' });
  expect(pausePassSale).not.toHaveBeenCalled();
  // A click on the text of the dialog is not a click on the row behind it.
  fireEvent.click(within(dialog).getAllByRole('listitem')[0]);
  expect(address()).toBe('/creator-hub/passes');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Pause sales' }));
  await waitFor(() => expect(pausePassSale).toHaveBeenCalledWith('gold'));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('says what to fix when sales cannot resume', async () => {
  (resumePassSale as jest.Mock).mockRejectedValue({ response: { status: 409, data: { error: { code: 'SALE_CANNOT_RESUME', message: 'No.', blockers: [{ code: 'PASS_CONTENT_INVALID', reason: 'A video of this pass is private.' }] } } } });
  show();
  await waitFor(async () => expect((await row(/Atlas pass/)).textContent).toContain('Sales paused'));
  await waitFor(async () => expect((await row(/Atlas pass/)).textContent).toContain('EUR 40.50'.replace(' ', '\u00a0')));
  await choose('Atlas pass', 'Resume sales');
  const dialog = await screen.findByRole('dialog', { name: 'Sales stay paused until this is fixed' });
  expect(dialog).toHaveTextContent('A video of this pass can’t be sold');
});
