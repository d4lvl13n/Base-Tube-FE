import React, { useState } from 'react';
import { ImagePlus, LayoutGrid, Maximize2, Minimize2, Redo2, Smartphone, Stamp, Type, Undo2 } from 'lucide-react';
import { compose } from '../copy/compose';
import { cn, IconButton, Popover } from '../ui';
import { LayoutPicker } from './LayoutPicker';
import { firstEmpty, isSlot, type Target } from './model';
import type { Composition } from './useComposition';

const Tool = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: React.ReactNode }>(function Tool({ icon, children, className, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        'flex h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 text-ui-xs font-medium text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg active:bg-st-fill-active data-[state=open]:bg-st-fill-active data-[state=open]:text-st-fg',
        'sm:h-9 sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-ui-sm [&_svg]:size-[1.125rem] sm:[&_svg]:size-4',
        className,
      )}
      {...rest}
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  );
});

export interface ToolbarProps {
  composition: Composition;
  phoneSize: boolean;
  onPhoneSize: (on: boolean) => void;
  large: boolean;
  onLarge: (on: boolean) => void;
  onPick: (target: Target) => void;
  onEditText: () => void;
}

/** What can be put on the thumbnail, and the way back. */
export function Toolbar({ composition, phoneSize, onPhoneSize, large, onLarge, onPick, onEditText }: ToolbarProps) {
  const { design, selected, select, undo, redo, canUndo, canRedo } = composition;
  const [choosing, setChoosing] = useState(false);
  return (
    <div role="toolbar" aria-label={compose.toolbar} className="flex items-center gap-1 max-[359px]:gap-0 sm:justify-center">
      <Popover label={compose.tools.layout} open={choosing} onOpenChange={setChoosing} trigger={<Tool icon={<LayoutGrid aria-hidden="true" />}>{compose.tools.layout}</Tool>}>
        <LayoutPicker composition={composition} onDone={() => setChoosing(false)} />
      </Popover>
      <Tool icon={<ImagePlus aria-hidden="true" />} onClick={() => onPick(firstEmpty(design) ?? (isSlot(selected) ? selected : 'a'))}>{compose.tools.image}</Tool>
      <Tool icon={<Type aria-hidden="true" />} onClick={onEditText}>{compose.tools.text}</Tool>
      <Tool icon={<Stamp aria-hidden="true" />} onClick={() => { if (design.logo) select('logo'); else onPick('logo'); }}>{compose.tools.logo}</Tool>
      <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-st-line-strong max-[359px]:hidden sm:mx-2" />
      <IconButton label={compose.undo} keys="⌘Z" side="top" disabled={!canUndo} onClick={undo} className="coarse:w-10"><Undo2 aria-hidden="true" /></IconButton>
      <IconButton label={compose.redo} keys="⇧⌘Z" side="top" disabled={!canRedo} onClick={redo} className="coarse:w-10"><Redo2 aria-hidden="true" /></IconButton>
      <IconButton label={compose.phoneSize} side="top" aria-pressed={phoneSize} onClick={() => onPhoneSize(!phoneSize)} className={cn('coarse:w-10', phoneSize && 'bg-st-fill-active text-st-fg')}><Smartphone aria-hidden="true" /></IconButton>
      <IconButton label={large ? compose.smaller : compose.larger} keys={large ? 'Esc' : undefined} side="top" onClick={() => onLarge(!large)} className="max-md:hidden">{large ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}</IconButton>
    </div>
  );
}
