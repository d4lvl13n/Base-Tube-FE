import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { StudioValidationFeedback } from '@basetube/api';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import type { StudioOutputValidation, StudioVersion } from '../../../types/thumbnailStudio';
import { ImageChecks } from '../ImageChecks';
import { mergeAnswers } from '../useCheckAnswers';

jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/thumbnailStudio', () => ({
  thumbnailStudioApi: { saveValidationFeedback: jest.fn() },
  studioError: (error: Error) => ({ code: 'ERROR', message: error.message }),
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;

const answer = (response: StudioValidationFeedback['response'], updatedAt = '2026-09-26T12:00:00Z'): StudioValidationFeedback => ({ checkCode: 'exact_text', response, createdAt: '2026-09-26T11:00:00Z', updatedAt });
const warning = (): StudioOutputValidation => ({
  schemaVersion: 1, status: 'checked', validatorVersion: 'test', observedText: [],
  checks: [{ code: 'exact_text', status: 'warning', expected: 'Your words', observed: 'Other words', explanation: 'The image text differs from your words.' }],
});
const version = (validation: StudioOutputValidation | null = warning()): StudioVersion => ({
  id: 'version-one', projectId: 'project-one', revisionId: 'revision-one', assetId: 'asset-one', parentVersionId: null, operationItemId: null,
  kind: 'generation', instruction: null, editing: null, createdAt: '2026-09-26T10:00:00Z', validationFeedback: [], validation,
});

let client: QueryClient;
beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  api.saveValidationFeedback.mockImplementation(async (versionId, input) => ({ versionId, validationFeedback: [{ ...answer(input.response), checkCode: input.checkCode }] }));
});
afterEach(() => client.clear());
const checks = (image: StudioVersion, twice = false) => (
  <QueryClientProvider client={client}><ImageChecks checking version={image} />{twice && <ImageChecks checking version={image} />}</QueryClientProvider>
);
const yes = () => screen.getAllByRole('button', { name: 'Yes' });
const no = () => screen.getAllByRole('button', { name: 'No' });

it('shows the answer saved on the server', () => {
  render(checks({ ...version(), validationFeedback: [answer('disputed')] }));
  expect(no()[0]).toHaveAttribute('aria-pressed', 'true');
  expect(yes()[0]).toHaveAttribute('aria-pressed', 'false');
  expect(api.saveValidationFeedback).not.toHaveBeenCalled();
});

it('waits for the server before showing an answer as given, everywhere the image is shown', async () => {
  let finish!: (value: Awaited<ReturnType<typeof api.saveValidationFeedback>>) => void;
  api.saveValidationFeedback.mockImplementationOnce(() => new Promise((done) => { finish = done; }));
  render(checks(version(), true));
  fireEvent.click(yes()[0]);
  await waitFor(() => expect(api.saveValidationFeedback).toHaveBeenCalledWith('version-one', { checkCode: 'exact_text', response: 'confirmed' }));
  no().forEach((button) => expect(button).toBeDisabled());
  yes().forEach((button) => expect(button).toHaveAttribute('aria-pressed', 'false'));
  finish({ versionId: 'version-one', validationFeedback: [answer('confirmed')] });
  await waitFor(() => yes().forEach((button) => expect(button).toHaveAttribute('aria-pressed', 'true')));
});

it('says that an answer was not saved, and sends the same one again only when asked', async () => {
  api.saveValidationFeedback.mockRejectedValueOnce(new Error('Connection lost.'));
  render(checks(version()));
  fireEvent.click(no()[0]);
  expect(await screen.findByRole('alert')).toHaveTextContent('Your answer wasn’t saved.');
  expect(no()[0]).toHaveAttribute('aria-pressed', 'false');
  expect(api.saveValidationFeedback).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await waitFor(() => expect(no()[0]).toHaveAttribute('aria-pressed', 'true'));
  expect(api.saveValidationFeedback.mock.calls).toEqual([1, 2].map(() => ['version-one', { checkCode: 'exact_text', response: 'disputed' }]));
  expect(screen.queryByRole('alert')).toBeNull();
});

it('does not carry a failed answer over to another image', async () => {
  api.saveValidationFeedback.mockRejectedValueOnce(new Error('Connection lost.'));
  const view = render(checks(version()));
  fireEvent.click(no()[0]);
  await screen.findByRole('alert');
  view.rerender(checks({ ...version(), id: 'version-two' }));
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.click(yes()[0]);
  await waitFor(() => expect(api.saveValidationFeedback).toHaveBeenLastCalledWith('version-two', { checkCode: 'exact_text', response: 'confirmed' }));
});

it.each(['pass', 'unknown', 'unavailable', 'absent'] as const)('asks nothing when a check is %s', (state) => {
  const image = version(state === 'absent' ? null : { ...warning(), ...(state === 'unavailable' ? { status: 'unavailable' as const } : { checks: [{ ...warning().checks[0], status: state }] }) });
  render(checks(image));
  expect(screen.queryByRole('button')).toBeNull();
});

it('keeps an answer when an older read of the project comes after it, and takes a newer one', async () => {
  const image = { ...version(), validationFeedback: [answer('confirmed', '2026-09-26T10:00:00Z')] };
  const view = render(checks(image));
  fireEvent.click(no()[0]);
  await waitFor(() => expect(no()[0]).toHaveAttribute('aria-pressed', 'true'));
  view.rerender(checks({ ...image, validationFeedback: [...image.validationFeedback] }));
  expect(no()[0]).toHaveAttribute('aria-pressed', 'true');
  view.rerender(checks({ ...image, validationFeedback: [answer('confirmed', '2026-09-26T13:00:00Z')] }));
  await waitFor(() => expect(yes()[0]).toHaveAttribute('aria-pressed', 'true'));
});

it('keeps the answers to different checks side by side', () => {
  const first = answer('confirmed');
  const second: StudioValidationFeedback = { ...answer('disputed'), checkCode: 'forbidden_logo' };
  expect(mergeAnswers([first], [second])).toEqual([first, second]);
});

it('shows what was asked for and what was read when an edit may have changed the text', async () => {
  const image = version({ ...warning(), checks: [{ code: 'preserve_headline', status: 'warning', expected: 'BEFORE', observed: 'AFTER', explanation: 'The text may have changed.' }] });
  render(checks(image));
  expect(screen.getByText('Asked for “BEFORE”, reads “AFTER”.')).toBeVisible();
  fireEvent.click(no()[0]);
  await waitFor(() => expect(api.saveValidationFeedback).toHaveBeenCalledWith(image.id, { checkCode: 'preserve_headline', response: 'disputed' }));
});
