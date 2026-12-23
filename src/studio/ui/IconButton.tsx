import React from 'react';
import { cn } from '../../lib/utils';
import { busyProps, buttonClass, type ButtonVariant } from './Button';
import { Spinner } from './Spinner';
import { Tooltip } from './Tooltip';

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> {
  /** Required: what the button does, read aloud and shown as its tooltip. */
  label: string;
  keys?: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
  tooltip?: boolean;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, keys, variant = 'ghost', size = 'md', loading = false, tooltip = true, side, className, children, disabled, onClick, type = 'button', ...rest },
  ref,
) {
  const button = (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      disabled={disabled && !loading}
      className={buttonClass(
        { variant, size },
        cn('px-0 coarse:px-0', size === 'sm' ? 'w-8 coarse:w-10 [&_svg]:size-4' : 'w-9 coarse:w-11 [&_svg]:size-[1.125rem]', className),
      )}
      {...rest}
      {...busyProps(loading, onClick)}
    >
      {loading ? <Spinner /> : children}
    </button>
  );
  return tooltip ? <Tooltip label={label} keys={keys} side={side}>{button}</Tooltip> : button;
});
