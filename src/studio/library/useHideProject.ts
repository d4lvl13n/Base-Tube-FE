import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { studioError, thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { invalidateStudioProjectLists, studioProjectKey } from '../../hooks/useStudioProject';
import { library } from '../copy/library';
import { toast } from '../ui';

/** Hides a project from the list, or shows it again (the server's archive flag). It opens and works normally meanwhile. */
export function useHideProject() {
  const account = useStudioAccount();
  const client = useQueryClient();
  const [changing, setChanging] = useState<string | null>(null);
  const setHidden = async (id: string, hidden: boolean) => {
    setChanging(id);
    try {
      const current = await thumbnailStudioApi.project(id);
      await thumbnailStudioApi.patchProject(id, current.lockVersion, { archived: hidden });
      invalidateStudioProjectLists(client, account);
      void client.invalidateQueries({ queryKey: studioProjectKey(id, account) });
      if (hidden) toast(library.projects.nowHidden, { action: { label: library.projects.undo, onClick: () => void setHidden(id, false) } });
    } catch (failure) {
      toast.error(studioError(failure).message);
    } finally {
      setChanging(null);
    }
  };
  return { setHidden, changing };
}
