import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const mockSelection = jest.fn();
let mockSession: 'member' | 'visitor' | 'loading' = 'member';
jest.mock('../../../contexts/ChannelSelectionContext', () => ({
  ChannelSelectionProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useChannelSelection: () => mockSelection(),
}));
jest.mock('../../shell/useSession', () => ({ useSession: () => mockSession }));
jest.mock('../../shell/AccountMenu', () => ({ AccountMenu: () => null }));

const CHANNELS = [
  { id: 1, name: 'Base Tube', handle: 'basetube', channel_image_url: null },
  { id: 2, name: 'Side Project', handle: 'side', channel_image_url: null },
];
const select = jest.fn();
const retry = jest.fn();
const selection = (over: object = {}) => ({ channels: CHANNELS, selectedChannel: CHANNELS[0], selectedChannelId: '1', setSelectedChannelId: select, isLoading: false, isError: false, retry, ...over });
const NO_CHANNEL = { channels: [], selectedChannel: undefined, selectedChannelId: '' };

const width = (value: number) => Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value });
const passes = process.env.REACT_APP_SHOW_PASSES;

function show(path = '/creator-hub', open = false) {
  process.env.REACT_APP_SHOW_PASSES = open ? 'true' : 'false';
  let HubFrame: React.ComponentType = () => null;
  // The switch is read once, when the menu's file is loaded.
  jest.isolateModules(() => { HubFrame = require('../HubFrame').default; });
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes><Route element={<HubFrame />}><Route path="*" element={<p>the page</p>} /></Route></Routes>
    </MemoryRouter>,
  );
}

// The frame must share this file's copy of React and of the router.
jest.mock('react', () => { const g = global as any; return (g.mockReactCopy ??= jest.requireActual('react')); });
jest.mock('react-router-dom', () => { const g = global as any; return (g.mockRouterCopy ??= jest.requireActual('react-router-dom')); });

beforeEach(() => { jest.clearAllMocks(); localStorage.clear(); mockSession = 'member'; width(1440); mockSelection.mockReturnValue(selection()); });
afterAll(() => { process.env.REACT_APP_SHOW_PASSES = passes; });

const menu = () => screen.getByRole('navigation', { name: 'Creator Hub' });

it('names the page, its place in the menu and the browser tab', () => {
  show('/creator-hub/analytics');
  expect(screen.getByText('the page')).toBeInTheDocument();
  expect(within(menu()).getByRole('link', { name: 'Analytics' })).toHaveAttribute('aria-current', 'page');
  expect(within(menu()).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  expect(document.title).toBe('Analytics – Base.Tube Creator Hub');
});

it('has one way to add videos', () => {
  show();
  expect(screen.getAllByRole('link', { name: 'Add videos' }).map((link) => link.getAttribute('href'))).toEqual(['/creator-hub/uploads']);
});

it('changes the channel, and creates one on the page that has the form', () => {
  show();
  fireEvent.keyDown(screen.getByRole('button', { name: 'Channel: Base Tube' }), { key: 'Enter' });
  expect(screen.getByRole('menuitem', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
  fireEvent.click(screen.getByRole('menuitemradio', { name: /Side Project/ }));
  expect(select).toHaveBeenCalledWith('2');
});

it('without a channel, offers to create one and not to add videos', () => {
  mockSelection.mockReturnValue(selection(NO_CHANNEL));
  show();
  expect(screen.getByRole('link', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
  expect(screen.queryByRole('link', { name: 'Add videos' })).not.toBeInTheDocument();
});

it('never takes a failed request for an account without a channel', () => {
  mockSelection.mockReturnValue(selection({ ...NO_CHANNEL, isError: true }));
  show();
  expect(screen.queryByRole('link', { name: 'Create channel' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Reload channels' }));
  expect(retry).toHaveBeenCalled();
});

it('shows a visitor no channel', () => {
  mockSession = 'visitor';
  mockSelection.mockReturnValue(selection(NO_CHANNEL));
  show('/creator-hub/monetization');
  expect(screen.queryByRole('link', { name: 'Create channel' })).not.toBeInTheDocument();
});

it('shows what is sold only where passes are open', () => {
  show('/creator-hub/passes/abc', false);
  expect(screen.queryByRole('group', { name: 'Business' })).not.toBeInTheDocument();
});

it('keeps a pass under Passes at its first address', () => {
  show('/creator-hub/passes/abc', true);
  expect(within(screen.getByRole('group', { name: 'Business' })).getByRole('link', { name: 'Passes' })).toHaveAttribute('aria-current', 'page');
});

it('folds to icons that keep their names', () => {
  show();
  fireEvent.click(screen.getByRole('button', { name: 'Collapse menu' }));
  expect(within(menu()).getByRole('link', { name: 'Videos' })).toHaveTextContent('');
  expect(screen.getByRole('button', { name: 'Expand menu' })).toBeInTheDocument();
});

it('on a phone, three pages are in the bar and all of them behind Menu', () => {
  width(375);
  show('/creator-hub/channels');
  expect(within(menu()).getAllByRole('link').map((link) => link.textContent)).toEqual(['Dashboard', 'Videos', 'Analytics']);
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(within(screen.getByRole('dialog')).getByRole('link', { name: 'Channels' })).toHaveAttribute('aria-current', 'page');
  // What floats over the page from outside the frame stays above the bar.
  expect(document.documentElement.style.getPropertyValue('--st-bottom-bar')).not.toBe('');
});
