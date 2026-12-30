import React from 'react';
import { usePassNote, useSavePassNote } from '../../../hooks/usePassSpaceCreator';
import { SPACE_LIMITS } from '../../../types/passSpace';
import { hubPassSpace } from '../../copy/hubPassSpace';
import { Button, InfoTip, LoadError, Panel, Skeleton } from '../../ui';
import { hubError } from '../hubError';
import { InPlaceForm, useInPlace } from './InPlace';

const words = hubPassSpace.note;

/** A few words only the holders read. Emptied, it is gone. */
export function PassNote({ passId }: { passId: string }) {
  const { data, isError, isFetching, refetch } = usePassNote(passId);
  const { mutateAsync } = useSavePassNote(passId);
  const { editing, opener, open, close } = useInPlace();
  const body = data?.note?.body ?? '';
  return (
    <Panel
      title={<span className="flex items-center gap-1.5">{words.title}<InfoTip label={words.title}>{words.info}</InfoTip></span>}
      actions={data && !editing && <Button ref={opener} size="sm" onClick={open}>{body ? words.edit : words.write}</Button>}
      bodyClassName={data && !editing && !body ? 'pt-0' : undefined}
    >
      {!data ? (isError ? <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError> : <Skeleton className="h-5 w-2/3" />)
        : editing ? <InPlaceForm label={words.title} value={body} max={SPACE_LIMITS.noteLength} action={words.save} onSave={(text) => mutateAsync(text)} failed={(error) => hubError(error, words.notSaved)} onClose={close} />
          : body && <p className="whitespace-pre-wrap break-words text-ui text-st-fg-2">{body}</p>}
    </Panel>
  );
}
