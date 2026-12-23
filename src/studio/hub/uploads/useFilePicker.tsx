import React, { useRef } from 'react';

const VIDEO_FILES = '.mp4,.mov,.avi,video/mp4,video/quicktime,video/x-msvideo';
export const IMAGE_FILES = 'image/jpeg,image/png,.jpg,.jpeg,.png';

/** The browser's own file window, opened by any button. Draw `input` once, anywhere. */
export function useFilePicker(label: string, onFiles: (files: File[]) => void, { multiple = false, accept = VIDEO_FILES }: { multiple?: boolean; accept?: string } = {}) {
  const field = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={field}
      type="file"
      hidden
      aria-label={label}
      multiple={multiple}
      accept={accept}
      onChange={({ target }) => {
        const files = Array.from(target.files ?? []);
        // The same file can be chosen twice in a row.
        target.value = '';
        if (files.length) onFiles(files);
      }}
    />
  );
  return { input, choose: () => field.current?.click() };
}
