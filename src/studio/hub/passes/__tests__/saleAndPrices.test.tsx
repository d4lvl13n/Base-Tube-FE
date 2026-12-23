import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { pausePassSale, resumePassSale } from '../../../../api/creatorBusiness';
import type { SaleSubject } from '../../business/passActions';
import { PriceTable } from '../PriceTable';
import { ResumeSaleButton, SaleControlButton } from '../SaleControls';

jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), pausePassSale: jest.fn(), resumePassSale: jest.fn() }));

const subject = (over: object = {}) => ({ passId: 'gold', title: 'Gold pass', status: 'on_sale', purchaseBlock: { canPurchase: true, code: null, reason: null }, salePause: null, ...over }) as SaleSubject;
const PAUSED = subject({ status: 'paused', salePause: { by: 'you', at: null, reason: null, canResume: true } });
const show = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

beforeEach(() => jest.clearAllMocks());

describe('the control of a sale', () => {
  it('asks before pausing, and stays open when it fails', async () => {
    (pausePassSale as jest.Mock).mockRejectedValue({ response: { status: 500, data: { error: { code: 'X', message: 'ER_LOCK_DEADLOCK: Deadlock found' } } } });
    show(<SaleControlButton pass={subject()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause sales' }));
    const dialog = await screen.findByRole('dialog', { name: 'Pause sales of “Gold pass”?' });
    expect(pausePassSale).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Pause sales' }).find((item) => dialog.contains(item))!);
    expect(await screen.findByRole('alert')).toHaveTextContent(/^Couldn’t pause sales\. Try again\.$/);
    expect(dialog).toBeInTheDocument();
  });

  it('resumes in one click', async () => {
    (resumePassSale as jest.Mock).mockResolvedValue({ pass: subject(), unchanged: false, message: 'ok' });
    show(<ResumeSaleButton pass={PAUSED} label="Resume" />);
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    await waitFor(() => expect(resumePassSale).toHaveBeenCalledWith('gold'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each([
    ['BaseTube paused it', subject({ salePause: { by: 'basetube', at: null, reason: 'Under review', canResume: false } })],
    ['it is a draft', subject({ status: 'draft' })],
    ['its state is not known', undefined],
  ])('is not drawn when %s', (_reason, pass) => {
    show(<SaleControlButton pass={pass} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

describe('the price of each tier', () => {
  it('says what is on sale and what is sold out', () => {
    render(<MemoryRouter><PriceTable currency="EUR" rows={[{ size: 10, priceCents: 1000, paid: 10, state: 'sold' }, { size: 20, priceCents: 1500, paid: 4, state: 'current' }]} /></MemoryRouter>);
    const [, first, second] = within(screen.getByRole('table', { name: 'Price of each tier' })).getAllByRole('row').map((row) => row.textContent!.replace(/\u00a0/g, ' '));
    expect(first).toBe('1Sold out10 of 10EUR 10.00');
    expect(second).toBe('2On sale now4 of 20EUR 15.00');
  });

  it('is not drawn for one price', () => {
    const { container } = render(<PriceTable currency="EUR" rows={[{ size: 10, priceCents: 1000 }]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
