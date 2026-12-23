import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'solid' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg font-medium ' +
  'transition-[background-color,color,border-color,box-shadow,transform,opacity] duration-150 ease-st-out active:scale-[0.97] ' +
  'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 aria-busy:pointer-events-none aria-busy:!opacity-100';

const VARIANTS: Record<ButtonVariant, string> = {
  // One filled button per view: the action that makes or buys something.
  primary:
    'bg-st-accent text-st-accent-ink font-semibold hover:bg-st-accent-hover ' +
    'disabled:bg-st-fill-active disabled:text-st-fg-2 disabled:opacity-100',
  // The filled button of a view where nothing is made or bought (a form, a dialog).
  solid: 'bg-st-fg text-st-shell hover:bg-white',
  secondary: 'border border-st-line-strong bg-st-fill text-st-fg hover:bg-st-fill-active',
  ghost: 'text-st-fg-2 hover:bg-st-fill-hover hover:text-st-fg',
  danger: 'border border-st-danger/30 bg-st-danger/10 text-st-danger-fg hover:bg-st-danger/20',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-ui-sm coarse:h-10 coarse:px-3 [&_svg]:size-3.5',
  md: 'h-9 gap-2 px-3.5 text-ui coarse:h-11 [&_svg]:size-4',
  lg: 'h-11 gap-2 rounded-xl px-5 text-ui [&_svg]:size-4',
};

export interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Takes the whole width of its container. */
  block?: boolean;
}

/** The classes of a button, for the rare element that cannot be a `Button` (a file label). */
export const buttonClass = ({ variant = 'secondary', size = 'md', block = false }: ButtonStyle = {}, className?: string) =>
  cn(BASE, VARIANTS[variant], SIZES[size], block && 'w-full', className);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyle {
  /** Work is running: the button keeps its width and cannot be pressed twice. */
  loading?: boolean;
}

/**
 * A button at work stays in place for the keyboard: switched off, the browser would drop the
 * focus. It takes no press, and Enter in its form sends nothing twice.
 */
export const busyProps = (loading: boolean, onClick?: React.MouseEventHandler<HTMLButtonElement>) =>
  loading ? { 'aria-busy': true, 'aria-disabled': true, onClick: (event: React.MouseEvent) => event.preventDefault() } : { onClick };

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, block, loading = false, disabled, className, children, onClick, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled && !loading}
      className={buttonClass({ variant, size, block }, className)}
      {...rest}
      {...busyProps(loading, onClick)}
    >
      {loading ? (
        <>
          <span className="inline-flex items-center gap-[inherit] opacity-0">{children}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
});

export interface ButtonLinkProps extends LinkProps, ButtonStyle {}

/** A link that looks like a button: it changes the page. */
export const ButtonLink = React.forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant, size, block, className, ...rest },
  ref,
) {
  return <Link ref={ref} className={buttonClass({ variant, size, block }, className)} {...rest} />;
});
