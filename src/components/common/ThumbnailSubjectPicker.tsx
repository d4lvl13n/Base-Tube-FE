import React, { useEffect, useState } from 'react';
import { editor } from '../../studio/copy/editor';
import { ImageField } from '../../studio/ui';

const text = editor.subject;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

function FilePreview({ file, alt }: { file: File; alt: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => { const value = URL.createObjectURL(file); setUrl(value); return () => URL.revokeObjectURL(value); }, [file]);
  return <img src={url || undefined} alt={alt} />;
}

/** One photo of the person, product or place that must stay recognizable. */
export function ThumbnailSubjectPicker({ value, onChange, disabled = false }: { value: File | null; onChange: (file: File | null) => void; disabled?: boolean }) {
  const [error, setError] = useState('');
  const choose = (file: File) => {
    if (!TYPES.includes(file.type) || file.size > MAX_BYTES || file.size === 0) { setError(text.wrongFile); return; }
    setError('');
    onChange(file);
  };
  return (
    <div className="my-4">
      <ImageField
        label={text.title}
        info={text.info}
        action={text.choose}
        accept={TYPES.join(',')}
        name={value?.name}
        preview={value && <FilePreview file={value} alt={text.selected} />}
        removeLabel={text.remove}
        onFile={choose}
        onRemove={() => { setError(''); onChange(null); }}
        disabled={disabled}
        error={error || undefined}
      />
      <p role="status" className="sr-only">{value ? text.added : ''}</p>
    </div>
  );
}
