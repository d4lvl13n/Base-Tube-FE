import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { tips } from '../../copy/tips';
import { replayTips } from '../store';
import { Tip } from '../Tip';

let mockAccount = 'clerk:tips';
jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => mockAccount }));

const { ideas, test: last } = tips.steps;
const later = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });
/** jsdom draws nothing: every observed control is in view. */
class InView {
  constructor(private seen: (entries: Array<{ isIntersecting: boolean }>) => void) {}
  observe() { this.seen([{ isIntersecting: true }]); }
  disconnect() {}
}
const real = window.IntersectionObserver;
beforeEach(() => {
  jest.useFakeTimers();
  mockAccount = 'clerk:tips';
  localStorage.clear();
  act(() => replayTips(mockAccount));
  window.IntersectionObserver = InView as unknown as typeof IntersectionObserver;
});
afterEach(() => { jest.useRealTimers(); window.IntersectionObserver = real; });

const Page = ({ title = 'Bread', downloaded = false }: { title?: string; downloaded?: boolean }) => (
  <>
    <Tip id="ideas" when={Boolean(title)} settle={title} untilUsed><button type="button">See ideas</button></Tip>
    <Tip id="test" when={downloaded}><button type="button">Download</button></Tip>
  </>
);

it('waits for the end of the writing, then shows once per account', () => {
  const page = render(<Page title="" />);
  later(3000);
  expect(screen.queryByText(ideas)).toBeNull();
  page.rerender(<Page title="Bre" />);
  later(600);
  page.rerender(<Page title="Bread" />);
  later(600);
  expect(screen.queryByText(ideas)).toBeNull();
  later(400);
  expect(screen.getByText(ideas)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: tips.close }));
  page.unmount();
  const again = render(<Page />);
  later(3000);
  expect(screen.queryByText(ideas)).toBeNull();
  // Another account has not read it. Asked for in the help, it is back.
  mockAccount = 'clerk:other';
  again.rerender(<Page />);
  later(1000);
  expect(screen.getByText(ideas)).toBeInTheDocument();
  mockAccount = 'clerk:tips';
  act(() => replayTips(mockAccount));
  again.rerender(<Page />);
  later(1000);
  expect(screen.getByText(ideas)).toBeInTheDocument();
});

it('shows one at a time, and the next once the first is closed', () => {
  render(<Page downloaded />);
  later(1000);
  expect(screen.getByText(ideas)).toBeInTheDocument();
  expect(screen.queryByText(last)).toBeNull();
  fireEvent.keyDown(document.body, { key: 'Escape' });
  later(1000);
  expect(screen.queryByText(ideas)).toBeNull();
  expect(screen.getByText(last)).toBeInTheDocument();
});

it('comes back when it left too fast to be read, not after', () => {
  const page = render(<Page />);
  later(1000);
  page.unmount();
  const second = render(<Page />);
  later(1000);
  expect(screen.getByText(ideas)).toBeInTheDocument();
  later(2500);
  second.unmount();
  render(<Page />);
  later(3000);
  expect(screen.queryByText(ideas)).toBeNull();
});

it('is not shown to someone who already used the control, nor without an account', () => {
  const page = render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: 'See ideas' }));
  later(3000);
  expect(screen.queryByText(ideas)).toBeNull();
  mockAccount = 'anonymous';
  page.rerender(<Page title="Another" />);
  later(3000);
  expect(screen.queryByText(ideas)).toBeNull();
});
