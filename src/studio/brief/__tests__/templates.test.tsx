import React, { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { emptyDesign } from '../../../types/studioComposition';
import { emptyStudioBrief } from '../../../types/thumbnailStudio';
import { Composer } from '../../create/Composer';
import { CreateFrame, useTemplateFill } from '../../create/CreateFrame';
import { TooltipProvider } from '../../ui';
import { OWN_LIBRARY, searchTemplates, templateDirection, templateImageUrl, variedTemplates, type StudioTemplate } from '../templates';
import { useBrief } from '../useBrief';

jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/thumbnailStudio', () => ({ thumbnailStudioApi: { designLibrary: jest.fn() }, studioError: (error: Error) => error }));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;

const template = (id: string, page: string, caption: string, headline: string, direction: string): StudioTemplate => ({
  id, page, image: `/thumbnails/${id}`, alt: `${caption} thumbnail`, caption, layout: '', direction, headline,
});
const library = {
  version: 1,
  pages: [{ slug: 'chess', name: 'Chess' }, { slug: 'meme', name: 'Meme' }],
  templates: [
    template('chess/01.webp', 'chess', 'Brilliant move', 'QUEEN SAC', 'Chess streamer style. A woman in awe beside a board. Text "QUEEN SAC" on top.'),
    template('chess/02.webp', 'chess', 'Blunder face', '', 'A player with head in hands over a lost board.'),
    template('meme/01.webp', 'meme', 'Reaction meme', 'NO WAY', 'A cartoon cat with huge eyes.'),
  ],
};

function Create({ title = '' }: { title?: string }) {
  const [value, setValue] = useState(() => ({ ...emptyStudioBrief(), videoTitle: title, overrides: { text: { mode: 'exact' as const, value: 'OLD WORDS' } } }));
  const brief = useBrief({ value, onChange: setValue as never });
  const fill = useTemplateFill(brief);
  return (
    <TooltipProvider>
      <CreateFrame onUseTemplate={fill.fill}>
        <div ref={fill.box}><Composer brief={brief} openTray={fill.openTray} action={null} onSubmit={() => undefined} /></div>
      </CreateFrame>
    </TooltipProvider>
  );
}
const show = (title = '') => render(
  <MemoryRouter><QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Create title={title} /></QueryClientProvider></MemoryRouter>,
);
const own = {
  pages: [{ slug: 'tech', name: 'Tech' }],
  templates: [{ ...template('worn-key', 'tech', 'Worn part up close', '', 'A worn keycap on a cheap keyboard.'), image: '/studio-templates/worn-key.webp', title: 'I used a $30 keyboard for 6 months', intent: 'long_test' as const, look: 'Fill the frame with the most worn part of my object.', search: ['laptop', 'computer'] }],
  notes: { 'chess/02.webp': { intent: 'mistake' as const, look: 'Show me with my head in my hands behind my lost result.', search: ['checkmate'] } },
};
/** `null`: this library cannot be read. */
const answer = (ours: object | null, theirs: object | null) => {
  global.fetch = jest.fn(async (address: string) => { const body = address === OWN_LIBRARY ? ours : theirs; return { ok: Boolean(body), status: body ? 200 : 500, json: async () => body }; }) as unknown as typeof fetch;
};
beforeEach(() => {
  answer(own, library);
  api.designLibrary.mockResolvedValue({ fonts: [], assets: [], videos: [], nextPage: null, templates: [] });
});

it('finds a template by type of video, topic and words, and fills what the image shows', async () => {
  show('My chess video');
  expect(await screen.findByRole('button', { name: 'Use the template Reaction meme' })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith('https://base.tube/thumbnail-templates.json');
  fireEvent.click(screen.getByRole('button', { name: 'Browse all' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose a template' });
  const found = () => within(dialog).getAllByRole('list')[0].children.length;
  const others = () => within(within(dialog).getByRole('region', { name: 'Other templates' })).getAllByRole('listitem').length;
  expect(found()).toBe(4);
  fireEvent.click(within(dialog).getByRole('combobox', { name: 'Type of video' }));
  fireEvent.click(await screen.findByRole('option', { name: 'Mistake' }));
  expect(found()).toBe(1);
  fireEvent.click(within(dialog).getByRole('combobox', { name: 'Type of video' }));
  fireEvent.click(await screen.findByRole('option', { name: 'Any type of video' }));
  fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search templates' }), { target: { value: 'queen' } });
  expect([found(), others()]).toEqual([1, 3]);
  fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search templates' }), { target: { value: 'fortnite' } });
  expect(within(dialog).getByText('No template matches your search.')).toBeInTheDocument();
  expect(others()).toBe(4);
  fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search templates' }), { target: { value: 'queen' } });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Use the template Brilliant move' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  // The look is copied, never the example's words. What the creator wrote stays.
  const scene = screen.getByRole('textbox', { name: 'What the image shows' });
  expect(scene).toHaveValue('Like this example but about my video: Chess streamer style. A woman in awe beside a board.');
  expect(screen.getByLabelText('Your words')).toHaveValue('OLD WORDS');
  expect(screen.getByLabelText('Video title or idea')).toHaveValue('My chess video');
  await waitFor(() => expect(scene).toHaveFocus());
});

it('goes to the title first when there is none', async () => {
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Use the template Reaction meme' }));
  await waitFor(() => expect(screen.getByLabelText('Video title or idea')).toHaveFocus());
});

it('hides the templates of the page when they cannot be read, and leaves the rest usable', async () => {
  answer(null, null);
  show();
  expect(screen.getByRole('heading', { name: 'Start from a template' })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Start from a template' })).not.toBeInTheDocument(), { timeout: 3000 });
  await act(async () => undefined);
  expect(screen.getByLabelText('Video title or idea')).toBeEnabled();
});

it('keeps the look of an example, not its story nor its words', () => {
  const look = (direction: string) => templateDirection({ layout: 'Split', direction });
  expect(look('My best brainrot got stolen. A boy cries on the left, a thief runs on the right. Text "STOLEN!" in red.')).toBe('Split layout, like this example but about my video: A boy cries on the left, a thief runs on the right.');
  // A first sentence about the look is part of it.
  expect(look('Minecraft style. A tower at night.')).toBe('Split layout, like this example but about my video: Minecraft style. A tower at night.');
  // Nothing but words on the image: the layout alone is left.
  expect(look('Text "3:00 AM" on black.')).toBe('Split layout, like this example but about my video.');
});

it('takes the look written for any video, without the subject of the example', () => {
  expect(templateDirection(own.templates[0])).toBe('Fill the frame with the most worn part of my object.');
});

it('finds templates by other words, plurals and accents, and the closest ones when no template has every word', () => {
  const all = [...own.templates, ...library.templates];
  const found = (search: string) => searchTemplates(all, [...own.pages, ...library.pages], search).map(({ id }) => id);
  expect(found('chess queen')).toEqual(['chess/01.webp']);
  expect(found('Laptops')).toEqual(['worn-key']);
  expect(found('long term test of my computer')).toEqual(['worn-key']);
  expect(found('queen zzzz')).toEqual(['chess/01.webp']);
  // "che" is on its way to chess, and a whole word wins over one that only starts alike.
  expect(found('che')).toEqual(['worn-key', 'chess/01.webp', 'chess/02.webp']);
  expect(found('cat')).toEqual(['meme/01.webp']);
  expect(found('zzzz')).toEqual([]);
  // A picture of the thing itself comes before those that only have the word among their other words.
  const [first] = all;
  const near = { ...first, id: 'near', search: ['drone'] };
  const drone = { ...first, id: 'drone', title: 'My drone fell in the sea' };
  expect(searchTemplates([near, drone], own.pages, 'drone').map(({ id }) => id)).toEqual(['drone', 'near']);
});

it('finds a design saved in Compose, and shows them all when no example matches', async () => {
  api.designLibrary.mockResolvedValue({ fonts: [], assets: [], videos: [], nextPage: null, templates: [{ templateId: 'duo', name: 'Cité Duo B', design: emptyDesign() }] });
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Browse all' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose a template' });
  const search = (value: string) => fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search templates' }), { target: { value } });
  // Found without its accent, and nothing says that there is no result.
  search('cite duo');
  expect(await within(dialog).findByRole('link', { name: 'Cité Duo B' })).toHaveAttribute('href', '/ai-thumbnails/projects/compose?template=duo');
  expect(within(dialog).queryByText('No template matches your search.')).not.toBeInTheDocument();
  search('chess');
  expect(within(dialog).queryByRole('link', { name: 'Cité Duo B' })).not.toBeInTheDocument();
  search('zzzz');
  expect(within(dialog).getByText('No template matches your search.')).toBeInTheDocument();
  expect(within(dialog).getByRole('link', { name: 'Cité Duo B' })).toBeInTheDocument();
});

it('shows one library when the other cannot be read', async () => {
  answer(own, null);
  show();
  expect(await screen.findByRole('button', { name: 'Use the template Worn part up close' })).toBeInTheDocument();
});

it('builds resized image addresses, and leaves our own images as they are', () => {
  const [first] = library.templates;
  expect(templateImageUrl(own.templates[0])).toBe('/studio-templates/worn-key.webp');
  expect(templateImageUrl(first)).toBe('https://base.tube/_next/image?url=%2Fthumbnails%2Fchess%2F01.webp&w=384&q=75');
});

it('mixes the topics in the first look at the library', () => {
  expect(variedTemplates(library.templates, 2).map((item) => item.page)).toEqual(['chess', 'meme']);
  expect(variedTemplates(library.templates, 8)).toHaveLength(3);
});
