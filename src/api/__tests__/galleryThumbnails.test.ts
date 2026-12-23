import api from '../index';
import { downloadGalleryThumbnail } from '../galleryThumbnails';

jest.mock('../index', () => ({ __esModule: true, default: { get: jest.fn() } }));

it('two images of one title never have the same file name', async () => {
  URL.createObjectURL = jest.fn(() => 'blob:file');
  URL.revokeObjectURL = jest.fn();
  const names: string[] = [];
  HTMLAnchorElement.prototype.click = jest.fn(function (this: HTMLAnchorElement) { names.push(this.download); });
  const answer = (name: string) => (api.get as jest.Mock).mockResolvedValueOnce({ data: new Blob(['image'], { type: 'image/png' }), headers: { 'content-disposition': `attachment; filename="${name}"` } });
  answer('Bread, thumbnail 2.png');
  await downloadGalleryThumbnail(12, 'Bread');
  answer('ai-thumbnail-13.png');
  await downloadGalleryThumbnail(13, 'Bread');
  expect(names).toEqual(['Bread, thumbnail 2.png', 'Bread, image 13.png']);
});

it('takes a composition from its saved version, and any other image from the gallery', async () => {
  URL.createObjectURL = jest.fn(() => 'blob:file');
  URL.revokeObjectURL = jest.fn();
  HTMLAnchorElement.prototype.click = jest.fn();
  const get = api.get as jest.Mock;
  get.mockResolvedValue({ data: new Blob(['image'], { type: 'image/png' }) });
  await downloadGalleryThumbnail(12, 'Bread');
  await downloadGalleryThumbnail('a1b2c3d4-0000-4000-8000-000000000001', 'City Duo');
  expect(get.mock.calls.map(([url]) => url)).toEqual([
    '/api/v1/users/me/thumbnails/12/download',
    '/api/v1/thumbnail-studio/versions/a1b2c3d4-0000-4000-8000-000000000001/export?format=png&size=original',
  ]);
});
