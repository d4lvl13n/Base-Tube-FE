import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import type { ThumbnailAudit } from '../../../types/ctr';
import { auditImage } from '../../../utils/studioAudit';
import { loadStudioCreateDraft, loadStudioDraft, studioCreateUrlForIdea } from '../../../utils/studioDraft';
import { AuditDetails } from '../AuditDetails';
import { AuditVerdict } from '../AuditVerdict';
import type { AuditSubject } from '../useFixInProject';

jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: jest.fn() }));
jest.mock('../../../api/thumbnailStudio', () => ({ thumbnailStudioApi: { upload: jest.fn(), profiles: jest.fn(), createProject: jest.fn() } }));
jest.mock('../../../utils/studioAudit', () => ({ ...jest.requireActual('../../../utils/studioAudit'), auditImage: jest.fn() }));

const audit = { overallScore: 6, confidence: 'high', detectedNiche: 'tech', heuristics: {}, strengths: ['Clear subject'], weaknesses: ['Small headline'], suggestions: ['Enlarge headline'] } as unknown as ThumbnailAudit;
const api = thumbnailStudioApi as unknown as Record<'upload' | 'profiles' | 'createProject', jest.Mock>;
const Destination = () => { const location = useLocation(); return <output data-testid="destination" data-fixes={(location.state as { studioFixes?: string } | null)?.studioFixes}>{location.pathname + location.search}</output>; };
const view = (result = audit, subject: AuditSubject = { title: 'My camera review', videoId: 'abcdefghijk' }) => render(
  <QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={['/ai-thumbnails/audit']}><Routes>
    <Route path="/ai-thumbnails/audit" element={<><AuditVerdict audit={result} subject={subject} /><AuditDetails audit={result} /></>} />
    <Route path="/ai-thumbnails/generate" element={<Destination />} />
    <Route path="/ai-thumbnails/projects/:id" element={<Destination />} />
  </Routes></MemoryRouter></QueryClientProvider>,
);
const fix = () => fireEvent.click(screen.getByRole('button', { name: 'Fix it in a project' }));

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  (useStudioAccount as jest.Mock).mockReturnValue('clerk:alice');
  (auditImage as jest.Mock).mockRejectedValue(new Error('unreadable'));
});

it('shows the assessment without presenting global confidence or an invented future score', () => {
  view();
  expect(screen.getByText('Small headline')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: /Score 6\.0 out of 10 Average/ })).toBeInTheDocument();
  expect(screen.queryByText(/High confidence|potential score/i)).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /Generate/ })).not.toBeInTheDocument();
});

it('opens the Studio create screen with the video title instead of generating images', async () => {
  view();
  fix();
  expect(await screen.findByTestId('destination')).toHaveTextContent('/ai-thumbnails/generate?video=abcdefghijk');
  expect(loadStudioCreateDraft('clerk:alice')?.brief.videoTitle).toBe('My camera review');
});

it('prefills the anonymous create screen through its draft', async () => {
  (useStudioAccount as jest.Mock).mockReturnValue('anonymous');
  view();
  fix();
  const id = new URLSearchParams((await screen.findByTestId('destination')).textContent!.split('?')[1]).get('draft');
  expect(loadStudioDraft(id)?.draft.videoTitle).toBe('My camera review');
});

it('keeps only checked fixes, manual context and the image in this account, ahead of a stale visitor draft', async () => {
  studioCreateUrlForIdea('Old idea', '', 'anonymous');
  const image = 'https://cdn.example/private.jpg?token=hidden';
  view({ ...audit, suggestions: ['More contrast', 'Use fewer words'] }, { title: 'Mon appareil', category: 'Photographie', image });
  fireEvent.click(screen.getByRole('checkbox', { name: 'More contrast' }));
  fix();
  expect((await screen.findByTestId('destination')).textContent).toBe('/ai-thumbnails/generate');
  expect(loadStudioDraft()).toBeNull();
  expect(loadStudioCreateDraft('clerk:bob')).toBeNull();
  expect(loadStudioCreateDraft('clerk:alice')).toMatchObject({
    audit: { image, niche: 'Photographie' },
    brief: { videoTitle: 'Mon appareil', visualDirection: 'Use fewer words',
      overrides: { rules: { additional: ['Channel topic: Photographie'] } } },
  });
});

it('opens the audited image itself in a project, with the checked fixes ready to apply', async () => {
  const file = new File(['x'], 'reviewed-thumbnail.jpg', { type: 'image/jpeg' });
  (auditImage as jest.Mock).mockResolvedValue({ file, portrait: true });
  api.upload.mockResolvedValue({ id: 'asset-1' });
  api.profiles.mockResolvedValue({ items: [{ id: 'style-1', version: 3, isDefault: true, readOnly: false }] });
  api.createProject.mockResolvedValue({ id: 'project-1' });
  view({ ...audit, suggestions: ['More contrast', 'Use fewer words'] }, { title: 'Mon appareil', category: 'Photographie', image: 'https://cdn.example/a.jpg' });
  fireEvent.click(screen.getByRole('checkbox', { name: 'More contrast' }));
  fix();
  const destination = await screen.findByTestId('destination');
  expect(destination).toHaveTextContent('/ai-thumbnails/projects/project-1?tab=edit');
  expect(destination).toHaveAttribute('data-fixes', 'Use fewer words');
  expect(api.upload).toHaveBeenCalledWith(file, 'source_image');
  expect(api.createProject).toHaveBeenCalledWith(expect.objectContaining({
    name: 'Mon appareil', importedAssetId: 'asset-1', sourceContext: { imageAssetId: 'asset-1' },
    briefInput: expect.objectContaining({ videoTitle: 'Mon appareil', outputFormat: 'portrait', profile: { id: 'style-1', version: 3 } }),
  }));
  // Nothing is left behind on the create screen.
  expect(loadStudioCreateDraft('clerk:alice')).toBeNull();
});

it('an audit without fixes does not offer to fix, and still leads to a project', async () => {
  view({ ...audit, suggestions: [], weaknesses: [] });
  expect(screen.getByText('Nothing to fix.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Make another version' }));
  expect(await screen.findByTestId('destination')).toHaveTextContent('/ai-thumbnails/generate?video=abcdefghijk');
});

it('fixes hidden behind "Show more" are still sent', async () => {
  view({ ...audit, suggestions: ['One', 'Two', 'Three', 'Four', 'Five'] });
  expect(screen.getAllByRole('checkbox')).toHaveLength(3);
  fix();
  await screen.findByTestId('destination');
  expect(loadStudioCreateDraft('clerk:alice')?.brief.visualDirection).toBe('One\nTwo\nThree\nFour\nFive');
});

it('audience opinions are said to be simulated, not measured, with no invented percentage', () => {
  view({ ...audit, personaVotes: { aggregateScore: 72, consensus: 'positive', votes: [
    { personaName: 'Newcomer', wouldClick: true, confidence: 81, reasoning: 'I get the promise.' },
    { personaName: 'Sceptic', wouldClick: false, confidence: 64, reasoning: 'Too loud.' },
  ] } } as unknown as ThumbnailAudit);
  const opinions = screen.getByRole('region', { name: 'Audience opinions' });
  expect(opinions).toHaveTextContent('Simulated by AI, not measured');
  expect(opinions).toHaveTextContent('1 of 2 would click');
  expect(opinions).not.toHaveTextContent(/%|72|81|64/);
  // An older audit does not say how many viewers were asked.
  expect(opinions).not.toHaveTextContent(/Only/);
});

it('audience opinions say what each viewer came for, and when one is missing', () => {
  view({ ...audit, personaVotes: { expected: 3, aggregateScore: 100, consensusLevel: 'unanimous', votes: [
    { personaName: 'First-time buyer', personaDescription: 'I want to know which one is for me.', wouldClick: true, confidence: 81, reasoning: 'I get the promise.' },
    { personaName: 'Daily user', personaDescription: 'I want a test I have not seen.', wouldClick: true, confidence: 64, reasoning: 'The badge looks new.' },
  ] } });
  const opinions = screen.getByRole('region', { name: 'Audience opinions' });
  expect(opinions).toHaveTextContent('I want to know which one is for me.');
  expect(opinions).toHaveTextContent('Only 2 of 3 viewers gave an opinion of their own.');
});

it('says that no viewer answered instead of leaving the opinions out', () => {
  view({ ...audit, personaVotes: { expected: 3, aggregateScore: 50, consensusLevel: 'divided', votes: [] } });
  const opinions = screen.getByRole('region', { name: 'Audience opinions' });
  expect(opinions).toHaveTextContent('No viewer gave an opinion');
  expect(opinions).not.toHaveTextContent('would click');
});
