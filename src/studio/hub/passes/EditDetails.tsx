import React, { useEffect, useId, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { passApi } from '../../../api/pass';
import type { Pass } from '../../../types/pass';
import { plainApiError } from '../../../utils/plainApiError';
import { common } from '../../copy/common';
import { hubPasses } from '../../copy/hubPasses';
import { Button, Dialog, Field, Input, Notice, RichTextField, toast } from '../../ui';

const words = hubPasses.details;
const TITLE_MAX = 120;

/**
 * The title and the description of a published pass. Nothing else can change: the server refuses
 * what would break the promise made to the holders.
 */
export function EditDetails({ open, onClose, pass }: { open: boolean; onClose: () => void; pass: Pass }) {
  const form = useId();
  const client = useQueryClient();
  const [title, setTitle] = useState(pass.title);
  const [description, setDescription] = useState(pass.description || '');
  const save = useMutation({
    mutationFn: () => passApi.updateDraftPass(pass.id, { title: title.trim(), description }),
    onSuccess: () => { toast.success(words.saved); onClose(); },
    // The answer leaves out the videos: the pass is read again instead of being replaced by it.
    onSettled: () => Promise.all([['pass', pass.id], ['creator-passes'], ['creatorBusiness']].map((queryKey) => client.invalidateQueries({ queryKey }))),
  });

  // Starts from the saved text each time it opens; the pass read again in between must not undo what is typed.
  useEffect(() => {
    if (!open) return;
    setTitle(pass.title);
    setDescription(pass.description || '');
    save.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const name = title.trim();
  const problem = !name ? words.needsName : name.length > TITLE_MAX ? words.tooLong(TITLE_MAX) : undefined;
  const changed = name !== pass.title.trim() || description !== (pass.description || '');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!problem && changed && !save.isPending) save.mutate();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      size="lg"
      locked={save.isPending}
      title={words.edit}
      footer={
        <>
          <Button disabled={save.isPending} onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" form={form} variant="solid" loading={save.isPending} disabled={Boolean(problem) || !changed}>{words.save}</Button>
        </>
      }
    >
      <form id={form} noValidate onSubmit={submit} className="space-y-5">
        <Field label={words.name} info={words.info} error={problem}><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
        <RichTextField label={words.description} value={description} onChange={setDescription} placeholder={words.placeholder} disabled={save.isPending} />
        {save.isError && <Notice tone="danger">{plainApiError(save.error, words.failed).message}</Notice>}
      </form>
    </Dialog>
  );
}
