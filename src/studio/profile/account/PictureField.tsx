import React, { useEffect, useId, useState } from 'react';
import { profile } from '../../copy/profile';
import { Avatar, Button, buttonClass, InfoTip } from '../../ui';
import { PICTURE_TYPES } from './accountForm';

const text = profile.account;

interface PictureFieldProps {
  /** The picture in use now. */
  saved?: string | null;
  /** The one chosen and not saved yet. */
  chosen?: File;
  name: string;
  error?: string;
  disabled: boolean;
  onChange: (file: File | undefined) => void;
}

/** The person's picture, at the shape others see, and the button that changes it. */
export function PictureField({ saved, chosen, name, error, disabled, onChange }: PictureFieldProps) {
  const id = useId();
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    if (!chosen) return setPreview(undefined);
    const url = URL.createObjectURL(chosen);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [chosen]);
  return (
    <div className="flex items-center gap-5">
      <Avatar src={preview ?? saved} name={name} className="size-20 text-heading" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label
            aria-disabled={disabled || undefined}
            className={buttonClass({ size: 'sm' }, 'cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-st-focus')}
          >
            <input
              type="file"
              className="sr-only"
              accept={PICTURE_TYPES.join(',')}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => { const file = event.target.files?.[0]; if (file) onChange(file); event.target.value = ''; }}
            />
            {saved || chosen ? text.pictureChange : text.pictureAdd}
          </label>
          {chosen && <Button size="sm" variant="ghost" disabled={disabled} onClick={() => onChange(undefined)}>{text.pictureUndo}</Button>}
          <InfoTip label={text.picture}>{text.pictureInfo}</InfoTip>
        </div>
        {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{error}</p>}
      </div>
    </div>
  );
}
