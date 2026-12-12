import { act, renderHook } from '@testing-library/react';
import useCTREngine from '../useCTREngine';
import { ctrApi } from '../../api/ctr';
import { auditPreview, auditReference, cleanAuditSource } from '../../utils/studioAudit';

jest.mock('../../api/index', () => ({}));
jest.mock('@clerk/clerk-react', () => ({ useUser: () => ({ isLoaded: true, isSignedIn: false }) }));
jest.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({}) }));
jest.mock('../useStudioBalance', () => ({ useStudioBalance: () => ({ refreshQuota: jest.fn() }) }));

it('retains the uploaded bytes and manual context only after a successful file audit, until cleared', async () => {
  jest.spyOn(ctrApi, 'getNiches').mockResolvedValue([]);
  const request = jest.spyOn(ctrApi, 'auditThumbnail').mockResolvedValue({ audit: {}, auditId: null } as any);
  const { result } = renderHook(() => useCTREngine());
  const file = new File(['foo'], 'private.png', { type: 'image/png' });
  const context = { title: 'Camera', niche: 'Tech' };
  await act(async () => { await result.current.auditByFile(file, false, context); });
  expect(request).toHaveBeenCalledWith({ imageBase64: 'Zm9v', context, includePersonas: false });
  expect(result.current.auditContext).toEqual(context);
  expect(result.current.auditThumbnailUrl).toBe('data:image/png;base64,Zm9v');
  expect(await auditPreview(result.current.auditThumbnailUrl!)).toBe('data:image/png;base64,Zm9v');
  act(() => result.current.clearAuditResult());
  expect(result.current.auditContext).toBeUndefined();
  expect(result.current.auditThumbnailUrl).toBeNull();
});

it.each(['javascript:alert(1)', 'https://alice:pwd@example.com/file', 'data:image/svg+xml;base64,YQ==', 'blob:dead', 'data:image/png;base64,' + 'a'.repeat(650000)])('rejects unsafe or oversized saved previews (%#)', image => {
  const source = cleanAuditSource({ niche: 'Photo', image, videoId: '../private' });
  expect(source?.image).toBeUndefined();
  expect(source?.missingImage).toBe(true);
  expect(source?.videoId).toBeUndefined();
});

it('rasterizes a local blob before navigation and converts the preview into a bounded reference on request', async () => {
  const decode = jest.spyOn(window, 'Image').mockImplementation(() => ({
    naturalWidth: 3840, naturalHeight: 2160, decode: async () => undefined,
  } as unknown as HTMLImageElement));
  const drawImage = jest.fn();
  const context = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as any);
  const encode = jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,Zm9v');
  const blob = jest.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => callback(new Blob(['foo'], { type: 'image/jpeg' })));
  try {
    const preview = await auditPreview('blob:local');
    expect(preview).toBe('data:image/jpeg;base64,Zm9v');
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1280, 720);
    expect(await auditReference(preview!)).toMatchObject({ name: 'reviewed-thumbnail.jpg', type: 'image/jpeg', size: 3 });
  } finally {
    decode.mockRestore(); context.mockRestore(); encode.mockRestore(); blob.mockRestore();
  }
});
