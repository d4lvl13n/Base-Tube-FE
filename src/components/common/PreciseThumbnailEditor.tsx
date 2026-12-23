import React from 'react';
import type { ThumbnailConversationState, ThumbnailEditing } from '../../types/thumbnail';
import type { StudioEditPreserve } from '../../types/thumbnailStudio';
import type { ThumbnailEditTarget } from '../../studio/compose/editInstructions';
import { LocalEditor } from '../../studio/compose/LocalEditor';
import { VersionEditor } from '../../studio/compose/VersionEditor';

export { preciseEditInstruction, REMOVE_TEXT_INSTRUCTION } from '../../studio/compose/editInstructions';
export type { ThumbnailEditTarget } from '../../studio/compose/editInstructions';

export interface ThumbnailEditVersion {
  editing?: ThumbnailEditing;
  imageUrl: string;
  id?: string | number;
  shareUrl?: string;
  conversation?: ThumbnailConversationState;
  parentVersionId?: string | number | null;
  label?: string;
}
/** An AI edit or a text change that the controlled editor can send in one click. */
export interface ThumbnailEditAction {
  kind: 'edit' | 'overlay';
  /** Which button it is: the change, the new words, or their removal. */
  role: 'change' | 'write' | 'remove';
  preserve?: StudioEditPreserve[];
  /** What the AI edit changes ('headline' for the text edits and text changes). */
  target: ThumbnailEditTarget;
  /** The creator's own words: the requested change or the exact text ('' removes the text). */
  text: string;
  /** 'Apply edit', 'Update text', 'Remove text' or 'Apply text'. */
  label: string;
  /** Nothing to send yet, or the editor is busy. */
  disabled: boolean;
  secondary: boolean;
  /** Sends it through onRequestEdit or onRequestOverlay. */
  run: () => void;
}
/** Starts saved-version work; only server-hydrated props can introduce a new version. */
export interface ControlledThumbnailEditor {
  version: ThumbnailEditVersion;
  versions?: readonly ThumbnailEditVersion[];
  onSelectVersion?: (version: ThumbnailEditVersion) => void;
  /**
   * `rawText` is the creator's own words: the exact text ('' removes it) or
   * the requested change. A promise resolving truthy means the edit started:
   * the field it came from is cleared.
   */
  onRequestEdit: (source: ThumbnailEditVersion, instruction: string, target: ThumbnailEditTarget, rawText?: string, preserve?: StudioEditPreserve[]) => void | Promise<unknown>;
  onRequestOverlay?: (source: ThumbnailEditVersion, text: string) => void | Promise<unknown>;
  pending?: boolean;
  /** What the change field starts with: fixes chosen elsewhere. */
  startWith?: string;
  /** The price of one AI edit, at the end of the plain buttons. */
  editCredits?: number | null;
  /** Draws each action itself, full width in its place. Without it, plain buttons with their price. */
  renderAction?: (action: ThumbnailEditAction) => React.ReactNode;
  /**
   * One part only: `text` (change or remove the text, or the free text layer)
   * or `change` (what to change, and what to keep). Without it, both.
   */
  panel?: 'text' | 'change';
}
type RefineThumbnail = (version: ThumbnailEditVersion, instruction: string) => Promise<ThumbnailEditVersion>;
type ChangeThumbnail = (version: ThumbnailEditVersion) => void;
type PreciseThumbnailEditorProps = { editCreditCost?: number; disabled?: boolean } & (
  | { controlled: ControlledThumbnailEditor; initial?: ThumbnailEditVersion; onRefine?: RefineThumbnail; onChange?: ChangeThumbnail }
  | { controlled?: undefined; initial: ThumbnailEditVersion; onRefine: RefineThumbnail; onChange: ChangeThumbnail }
);

/** Changes one image: a saved version of a project (`controlled`), or an image of the video upload page. */
export function PreciseThumbnailEditor({ initial, onRefine, onChange, disabled = false, editCreditCost, controlled }: PreciseThumbnailEditorProps) {
  if (controlled) return <VersionEditor controlled={controlled} disabled={disabled} />;
  return <LocalEditor initial={initial!} onRefine={onRefine!} onChange={onChange!} disabled={disabled} price={editCreditCost} />;
}
