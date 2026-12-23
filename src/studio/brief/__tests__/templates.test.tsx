import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { emptyStudioBrief } from '../../../types/thumbnailStudio';
import { Composer } from '../../create/Composer';
import { CreateFrame, useTemplateFill } from '../../create/CreateFrame';
import { TooltipProvider } from '../../ui';
import { matchesSearch, templateDirection, templateImageUrl, variedTemplates, type StudioTemplate } from '../templates';
import { useBrief } from '../useBrief';

const template = (id: string, page: string, caption: string, headline: string, direction: string): StudioTemplate => ({
  id, page, image: `/thumbnails/${id}`, alt: `${caption} thumbnail`, caption, layout: '', direction, headline,
});
const library = {
  version: 1,
  categories: [{ id: 'game', label: 'Games' }, { id: 'style', label: 'Creator styles' }],
  pages: [{ slug: 'chess', name: 'Chess', category: 'game' }, { slug: 'meme', name: 'Meme', category: 'style' }],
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
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Create title={title} /></QueryClientProvider>,
);
const answer = (body: object) => { global.fetch = jest.fn().mockResolvedValue(body) as unknown as typeof fetch; };
beforeEach(() => answer({ ok: true, json: async () => library }));

it('finds a template by kind, topic and words, and fills what the image shows', async () => {
  show('My chess video');
  expect(await screen.findByRole('button', { name: 'Use the template Reaction meme' })).toBeInTheDocument();
  expect(global.fetch).toHaveBeenCalledWith('https://base.tube/thumbnail-templates.json');
  fireEvent.click(screen.getByRole('button', { name: 'Browse all' }));
  const dialog = await screen.findByRole('dialog', { name: 'Choose a template' });
  expect(within(dialog).getAllByRole('listitem')).toHaveLength(3);
  fireEvent.click(within(dialog).getByRole('radio', { name: 'Games' }));
  expect(within(dialog).getAllByRole('listitem')).toHaveLength(2);
  fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search templates' }), { target: { value: 'queen' } });
  expect(within(dialog).getAllByRole('listitem')).toHaveLength(1);
  fireEvent.change(within(dialog).getByRole('searchbox', { name: 'Search templates' }), { target: { value: 'fortnite' } });
  expect(within(dialog).getByText('No template matches your search.')).toBeInTheDocument();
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
  answer({ ok: false, status: 500 });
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

it('matches every word of a search and builds resized image addresses', () => {
  const [first] = library.templates;
  expect(matchesSearch(first, 'Chess', 'chess queen')).toBe(true);
  expect(matchesSearch(first, 'Chess', 'chess fortnite')).toBe(false);
  expect(templateImageUrl(first)).toBe('https://base.tube/_next/image?url=%2Fthumbnails%2Fchess%2F01.webp&w=384&q=75');
});

it('mixes the topics in the first look at the library', () => {
  expect(variedTemplates(library.templates, 2).map((item) => item.page)).toEqual(['chess', 'meme']);
  expect(variedTemplates(library.templates, 8)).toHaveLength(3);
});
