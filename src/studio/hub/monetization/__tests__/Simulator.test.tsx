import React, { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SimulatorPage from '../SimulatorPage';
import { SimulatorPanel, type LinkedPass } from '../SimulatorPanel';

const show = (screenToShow: React.ReactElement) => render(<MemoryRouter>{screenToShow}</MemoryRouter>);
/** The page's words, with plain spaces: an amount keeps its currency on the same line. */
const plain = (item: Element) => item.textContent!.replace(/\u00a0/g, ' ').replace(/\u200b/g, '');
/** A line or a figure is its name, then its value. */
const valueOf = (name: string | RegExp) => {
  const term = screen.getAllByRole('term').find((item) => (typeof name === 'string' ? item.textContent === name : name.test(item.textContent ?? '')));
  return within(term!.parentElement!).getAllByRole('definition').map((item) => plain(item));
};
const type = (label: string, text: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: text } });
const EARNINGS = 'Estimated earnings from first sales';

describe('the simulator page', () => {
  it('shows one estimate, what it is made of, and the same pass when fewer or more sell', () => {
    show(<SimulatorPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Earnings simulator' })).toBeInTheDocument();
    // 5,000 subscribers, 2% buy: 100 passes at 10.
    expect(valueOf(EARNINGS)).toEqual(['EUR 900.00', '100 of 500 passes sold']);
    expect(valueOf('Customers pay')).toEqual(['EUR 1,000.00']);
    expect(valueOf('From 10 resales in a year')).toEqual(['EUR 5.00']);
    expect(valueOf('First year in total')).toEqual(['EUR 905.00']);
    const levels = within(screen.getByRole('list', { name: 'Earnings by passes sold' })).getAllByRole('listitem');
    expect(levels.map(plain)).toEqual([
      expect.stringMatching(/125 passes.*2\.5% of subscribers.*EUR 1,125\.00/),
      expect.stringMatching(/250 passes.*5% of subscribers.*EUR 2,250\.00/),
      expect.stringMatching(/375 passes.*7\.5% of subscribers.*EUR 3,375\.00/),
      expect.stringMatching(/500 passes.*10% of subscribers.*EUR 4,500\.00/),
    ]);
  });

  it('follows every entry, and reads 5,000 as five thousand', async () => {
    show(<SimulatorPage />);
    type('Subscribers', '10,000');
    type('Subscribers who buy a pass', '1,5');
    type('Price', '12.50');
    fireEvent.click(screen.getByRole('combobox', { name: 'Currency' }));
    fireEvent.click(await screen.findByRole('option', { name: 'USDC' }));
    expect(valueOf(EARNINGS)).toEqual(['USDC 1,687.50', '150 of 500 passes sold']);
  });

  it('prices by tiers, the cheapest first, and says why a grid can’t be made', () => {
    show(<SimulatorPage />);
    fireEvent.click(screen.getByRole('radio', { name: 'Price rises by tiers' }));
    expect(screen.getByLabelText('Start price')).toHaveValue('10');
    // 100 sold are all in the first tier.
    expect(valueOf(EARNINGS)).toEqual(['EUR 900.00', '100 of 500 passes sold']);
    type('Final price', '5');
    expect(screen.getByRole('status')).not.toBeEmptyDOMElement();
    expect(valueOf(EARNINGS)[0]).toBe('—');
  });

  it('counts a resale at the price of the pass until another is given', () => {
    show(<SimulatorPage />);
    expect(screen.getByLabelText('Average resale price')).toHaveAttribute('placeholder', '10');
    type('Average resale price', '40');
    type('Passes resold in a year', '50');
    expect(valueOf('From 50 resales in a year')).toEqual(['EUR 100.00']);
  });

  it('asks for what is missing, and warns when there are more passes than subscribers', () => {
    show(<SimulatorPage />);
    type('Price', '');
    expect(valueOf(EARNINGS)).toEqual(['—', 'Set a price and a number of passes']);
    expect(screen.queryByText('Customers pay')).not.toBeInTheDocument();
    type('Price', '10');
    type('Subscribers', '100');
    expect(screen.getByText('There are more passes than subscribers')).toBeInTheDocument();
  });
});

describe('the simulator beside a form', () => {
  function Form({ linked }: { linked?: LinkedPass }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>Open</button>
        <input aria-label="Form field" />
        <SimulatorPanel open={open} onClose={() => setOpen(false)} linked={linked} />
      </>
    );
  }
  const openWith = (linked?: LinkedPass) => {
    const result = show(<Form linked={linked} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    return result;
  };

  it('reads the pass from the form, and does not ask for it again', () => {
    const { rerender } = openWith({ price: 20, cap: 50, currency: 'USD' });
    expect(valueOf(EARNINGS)).toEqual(['USD 900.00', '50 of 50 passes sold']);
    expect(screen.queryByLabelText('Price')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Number of passes')).not.toBeInTheDocument();
    rerender(<MemoryRouter><Form linked={{ price: 40, cap: 50, currency: 'USD' }} /></MemoryRouter>);
    expect(valueOf(EARNINGS)[0]).toBe('USD 1,800.00');
  });

  it('reads a grid from the form, with its own number of passes', () => {
    openWith({ currency: 'EUR', tiers: [{ size: 60, priceCents: 500 }, { size: 60, priceCents: 1000 }] });
    // 100 of them: 60 at 5, 40 at 10.
    expect(valueOf(EARNINGS)).toEqual(['EUR 630.00', '100 of 120 passes sold']);
  });

  it('waits for the form to have a price', () => {
    openWith({});
    expect(valueOf(EARNINGS)).toEqual(['—', 'Set a price and a number of passes']);
  });

  it('leaves the form usable, and closes with Escape or its button', () => {
    openWith({ price: 20, cap: 50 });
    const panel = screen.getByRole('complementary', { name: 'Earnings simulator' });
    expect(panel).toHaveFocus();
    screen.getByLabelText('Form field').focus();
    expect(screen.getByLabelText('Form field')).toHaveFocus();
    fireEvent.keyDown(screen.getByLabelText('Form field'), { key: 'Escape' });
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    // The person was in the form: the focus is not taken from them.
    expect(screen.getByLabelText('Form field')).toHaveFocus();
    screen.getByRole('button', { name: 'Open' }).focus();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close the simulator' }));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();
  });
});
