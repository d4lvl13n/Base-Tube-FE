import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThumbnailSubjectPicker } from '../ThumbnailSubjectPicker';
const photo = new File(['photo'], 'subject.jpg', { type: 'image/jpeg' });
function Picker() {
  const [value, setValue] = useState<File | null>(null);
  return <ThumbnailSubjectPicker value={value} onChange={setValue} />;
}
beforeEach(() => {
  jest.clearAllMocks();
  URL.createObjectURL = jest.fn(() => 'blob:test');
  URL.revokeObjectURL = jest.fn();
});
it('accepts a subject photo and rejects invalid input without replacing it', () => {
  render(<Picker />);
  fireEvent.change(screen.getByLabelText('Subject photo'), { target: { files: [photo] } });
  expect(screen.getByRole('img', { name: 'Selected subject photo' })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Subject photo'), { target: { files: [new File(['bad'], 'bad.svg', { type: 'image/svg+xml' })] } });
  expect(screen.getByRole('alert')).toHaveTextContent('JPEG, PNG or WebP');
  expect(screen.getByText('subject.jpg')).toBeInTheDocument();
  expect(screen.getByText('Photo added to this thumbnail')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
  expect(screen.queryByRole('img', { name: 'Selected subject photo' })).not.toBeInTheDocument();
});
it('offers only an intentional photo reference and never a video/frame selector', () => {
  const view = render(<Picker />);
  expect(screen.queryByLabelText('Video for subject frames')).not.toBeInTheDocument();
  expect(view.container.querySelector('input[accept="video/*"]')).toBeNull();
  expect(screen.getByLabelText('Subject photo')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
});

it('cannot be changed while thumbnails are being made', () => {
  const onChange = jest.fn();
  render(<ThumbnailSubjectPicker value={photo} onChange={onChange} disabled />);
  expect(screen.getByLabelText('Subject photo')).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Remove photo' })).toBeDisabled();
});
