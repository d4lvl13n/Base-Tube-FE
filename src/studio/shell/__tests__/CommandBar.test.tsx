import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { emptyDesign } from '../../../types/studioComposition';
import CommandBar from '../CommandBar';

jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../useSession', () => ({ useSession: () => 'member' }));
jest.mock('../../../api/thumbnailStudio', () => ({ thumbnailStudioApi: { designLibrary: jest.fn(), projects: jest.fn() }, studioError: (error: Error) => error }));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;

const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };
const type = (words: string) => fireEvent.change(screen.getByRole('combobox'), { target: { value: words } });

it.each(['city', 'template'])('finds a saved template with "%s" and opens it', async (words) => {
  Element.prototype.scrollIntoView = jest.fn();
  api.projects.mockResolvedValue({ items: [], nextCursor: null });
  api.designLibrary.mockResolvedValue({ fonts: [], assets: [], videos: [], nextPage: null, templates: [{ templateId: 'duo', name: 'City Duo B', design: emptyDesign() }] });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><CommandBar open onOpenChange={() => undefined} /><Address /></MemoryRouter></QueryClientProvider>);
  expect(api.designLibrary).not.toHaveBeenCalled();
  type(words);
  fireEvent.click(await screen.findByRole('option', { name: 'City Duo B' }));
  expect(screen.getByTestId('address')).toHaveTextContent('/ai-thumbnails/projects/compose?template=duo');
});
