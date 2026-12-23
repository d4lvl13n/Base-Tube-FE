import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { thumbnailPackagingApi, type SavedThumbnailStyle } from '../../api/thumbnailPackaging';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { useSavedLooks } from '../brief/LookPicker';
import { LOOKS_CHANGED } from '../brief/LookPicker';
import { common } from '../copy/common';
import { savedLooks as text } from '../copy/settings';
import { Button, IconButton, InfoTip, Thumb, toast } from '../ui';
import { RemoveDialog } from './RemoveDialog';

const FIRST = 8;

/** The thumbnails whose look the creator saved, to remove the ones no longer wanted. Nothing is shown while there is none. */
export function SavedLooks() {
  const account = useStudioAccount();
  const client = useQueryClient();
  const looks = useSavedLooks();
  const [all, setAll] = useState(false);
  const [removing, setRemoving] = useState<SavedThumbnailStyle | null>(null);
  const [open, setOpen] = useState(false);
  if (!looks.data?.length) return null;

  const remove = async (look: SavedThumbnailStyle) => {
    try {
      await thumbnailPackagingApi.remove(look.id);
      client.setQueryData<SavedThumbnailStyle[]>(['thumbnail-studio', account, 'saved-looks'], (list) => list?.filter((item) => item.id !== look.id));
      // The pickers of the other pages listen to this.
      window.dispatchEvent(new Event(LOOKS_CHANGED));
      toast.success(text.removed(look.name));
    } catch {
      toast.error(text.notRemoved(look.name));
    }
  };

  return (
    <section aria-labelledby="saved-looks" className="pt-4">
      <h3 id="saved-looks" className="mb-3 flex items-center gap-1.5 text-title font-semibold text-st-fg">{text.title}<InfoTip label={text.title}>{text.info}</InfoTip></h3>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-4">
        {(all ? looks.data : looks.data.slice(0, FIRST)).map((look) => (
          <li key={look.id} className="min-w-0">
            <Thumb src={look.imageUrl} alt="" />
            <div className="mt-1 flex min-h-8 items-center gap-1">
              <p className="min-w-0 flex-1 truncate text-ui-sm text-st-fg-2">{look.name}</p>
              <IconButton size="sm" label={text.remove(look.name)} tooltip={false} onClick={() => { setRemoving(look); setOpen(true); }} className="-mr-1 size-7 text-st-fg-3 coarse:size-10 [&_svg]:size-3.5"><X aria-hidden="true" /></IconButton>
            </div>
          </li>
        ))}
      </ul>
      {looks.data.length > FIRST && <Button size="sm" className="mt-4" onClick={() => setAll(!all)}>{all ? common.showLess : common.showMore}</Button>}
      {removing && <RemoveDialog open={open} onOpenChange={setOpen} title={text.removeTitle(removing.name)} body={text.removeBody} action={text.removeAction} onConfirm={() => remove(removing)} />}
    </section>
  );
}
