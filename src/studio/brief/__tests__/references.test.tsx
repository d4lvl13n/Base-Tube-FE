import React, { useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../../api/thumbnailStudio';
import { studioAssetRefreshDelay } from '../../../hooks/useStudioAssets';
import { studioProject } from '../../../tests/fixtures/studio';
import { defaultStudioSettings, type StudioAsset, type StudioBriefInputV1, type StudioRevision } from '../../../types/thumbnailStudio';
import { TooltipProvider } from '../../ui';
import { LookPicker } from '../LookPicker';
import { AddMenu, ReferenceTiles } from '../ReferenceTiles';
import { useBrief } from '../useBrief';
import { useReferences } from '../useReferences';

jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:alice' }));
jest.mock('../../../api/thumbnailPackaging', () => ({ thumbnailPackagingApi: { list: async () => [] } }));
jest.mock('../../../api/thumbnailStudio', () => ({
  thumbnailStudioApi: { upload: jest.fn(), asset: jest.fn() },
  studioError: (error: Error) => ({ code: 'ERROR', message: error.message }),
}));
const api = thumbnailStudioApi as jest.Mocked<typeof thumbnailStudioApi>;
const asset = (id: string, extra: object = {}) => ({ id, kind: 'image', url: `https://signed.example/${id}`, originalName: `${id}.png`, ...extra }) as unknown as StudioAsset;

let client: QueryClient;
let latest: StudioBriefInputV1;
beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  api.asset.mockImplementation(async (id) => asset(id));
});
afterEach(() => client.clear());

function Images({ revision }: { revision: StudioRevision }) {
  const [value, setValue] = useState(revision.briefInput);
  latest = value;
  const references = useReferences(useBrief({ value, onChange: setValue, revision }));
  return <><AddMenu references={references} /><ReferenceTiles references={references} /><LookPicker references={references} />{references.error && <p role="alert">{references.error.message}</p>}</>;
}
const open = (settings: object = {}) => {
  const revision = studioProject().currentRevision;
  if (Object.keys(settings).length) revision.profileSnapshot = { id: 'profile', version: 2, name: 'My channel', settings: { ...defaultStudioSettings(), ...settings } };
  return render(<QueryClientProvider client={client}><TooltipProvider><Images revision={revision} /></TooltipProvider></QueryClientProvider>);
};
const png = (name: string, size = 5) => {
  const file = new File(['image'], name, { type: 'image/png' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};
const put = (label: string, ...files: File[]) => fireEvent.change(screen.getByLabelText(label), { target: { files } });

it.each([
  ['Your face', 'face', 'faceAssetId'],
  ['Upload a look', 'style', 'styleAssetId'],
] as const)('uploads %s and shows it with its name', async (label, purpose, field) => {
  api.upload.mockResolvedValue(asset('uploaded'));
  open();
  const file = png('mine.png');
  put(label, file);
  await waitFor(() => expect(api.upload).toHaveBeenCalledWith(file, purpose));
  await waitFor(() => expect(latest.overrides[field]).toBe('uploaded'));
  expect(await screen.findByRole('img', { name: 'uploaded.png' })).toHaveAttribute('src', 'https://signed.example/uploaded');
});

it('takes several photos of the subject, four at most, and changes nothing when one is refused', async () => {
  let count = 0;
  api.upload.mockImplementation(async () => asset(`photo-${++count}`));
  open();
  put('Photos', png('a.png'), png('b.png'), png('c.png'));
  await waitFor(() => expect(latest.subjectAssetIds).toEqual(['photo-1', 'photo-2', 'photo-3']));
  await waitFor(() => expect(screen.getAllByRole('img')).toHaveLength(3));
  put('Photos', png('d.png'), png('e.png'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Use up to four photos.');
  put('Photos', png('huge.png', 11 * 1024 * 1024));
  expect(screen.getByRole('alert')).toHaveTextContent('Choose a PNG, JPEG or WebP image up to 10 MB.');
  expect(latest.subjectAssetIds).toHaveLength(3);
  expect(api.upload).toHaveBeenCalledTimes(3);
});

it('shows the logo of the channel style, and gives it back after it was taken off', async () => {
  open({ logoAssetId: 'channel-logo' });
  expect(await screen.findByRole('img', { name: 'channel-logo.png' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Remove logo' }));
  expect(latest.overrides.logoAssetId).toBeNull();
  fireEvent.keyDown(screen.getByRole('button', { name: 'Add' }), { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Use the channel style’s logo' }));
  expect(latest.overrides).not.toHaveProperty('logoAssetId');
  expect(await screen.findByRole('img', { name: 'channel-logo.png' })).toBeInTheDocument();
});

describe('a logo', () => {
  const { createObjectURL, revokeObjectURL } = URL;
  afterEach(() => { URL.createObjectURL = createObjectURL; URL.revokeObjectURL = revokeObjectURL; jest.restoreAllMocks(); });
  const image = () => {
    const made: Array<{ onload: () => void; onerror: () => void }> = [];
    URL.createObjectURL = jest.fn(() => 'blob:logo');
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(window, 'Image').mockImplementation(() => {
      const next = { naturalWidth: 300, naturalHeight: 150, src: '', onload: () => undefined, onerror: () => undefined };
      made.push(next);
      return next as unknown as HTMLImageElement;
    });
    return made;
  };

  it('is opened in the browser before it is sent, and shows that it is on its way', async () => {
    const made = image();
    api.upload.mockResolvedValue(asset('logo'));
    open();
    put('Logo', png('logo.png'));
    expect(screen.getByRole('status', { name: 'Uploading…' })).toBeInTheDocument();
    expect(api.upload).not.toHaveBeenCalled();
    await act(async () => made[0].onload());
    await waitFor(() => expect(latest.overrides.logoAssetId).toBe('logo'));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:logo');
  });

  it('that cannot be opened is refused', async () => {
    const made = image();
    open();
    put('Logo', png('logo.png'));
    await act(async () => made[0].onerror());
    expect(await screen.findByRole('alert')).toHaveTextContent('This image can’t be read. Choose another one.');
    expect(api.upload).not.toHaveBeenCalled();
  });
});

it('renews the address of an image before it expires', async () => {
  jest.useFakeTimers();
  try {
    let version = 0;
    api.asset.mockImplementation(async (id) => asset(id, { url: `https://signed.example/${id}?v=${++version}`, urlExpiresAt: new Date(Date.now() + 75_000).toISOString() }));
    open({ logoAssetId: 'channel-logo' });
    expect(await screen.findByRole('img', { name: 'channel-logo.png' })).toHaveAttribute('src', expect.stringContaining('v=1'));
    await act(async () => { jest.advanceTimersByTime(16_000); });
    await waitFor(() => expect(screen.getByRole('img', { name: 'channel-logo.png' })).toHaveAttribute('src', expect.stringContaining('v=2')));
  } finally {
    jest.useRealTimers();
  }
});

it.each([
  ['five minutes', 300_000, 240_000],
  ['ninety seconds', 90_000, 30_000],
  ['the past', -1_000, 15_000],
  ['a month', 30 * 24 * 3600_000, 240_000],
])('renews an address that expires in %s after the right delay', (_label, expiresIn, delay) => {
  const now = Date.parse('2026-09-26T12:00:00Z');
  expect(studioAssetRefreshDelay({ urlExpiresAt: new Date(now + expiresIn).toISOString() } as StudioAsset, now)).toBe(delay);
  expect(studioAssetRefreshDelay(undefined, now)).toBe(240_000);
});
