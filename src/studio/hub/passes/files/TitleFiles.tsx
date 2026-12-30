import React, { useState } from 'react';
import type { FileToSend } from '../../../../lib/uploads/passFileUploads';
import { SPACE_LIMITS } from '../../../../types/passSpace';
import { common } from '../../../copy/common';
import { hubPassSpace } from '../../../copy/hubPassSpace';
import { fileSize } from '../../../fileSize';
import { Button, Dialog, Field, Input, Notice, Textarea } from '../../../ui';
import type { NewFiles } from './newFiles';

const words = hubPassSpace.files;

export interface TitleFilesProps {
  files: NewFiles['accepted'];
  /** One sentence per file that was chosen with them and cannot be added. */
  refused: readonly string[];
  onAdd: (files: FileToSend[]) => void;
  onClose: () => void;
}

/** The files just chosen get what buyers will read. The title starts empty: the name of a file is not one. */
export function TitleFiles({ files, refused, onAdd, onClose }: TitleFilesProps) {
  const [texts, setTexts] = useState(() => files.map(() => ({ name: '', description: '' })));
  const [checked, setChecked] = useState(false);
  const write = (index: number, change: Partial<(typeof texts)[number]>) => setTexts(texts.map((text, at) => (at === index ? { ...text, ...change } : text)));

  const add = (event: React.FormEvent) => {
    event.preventDefault();
    setChecked(true);
    if (texts.some(({ name }) => !name.trim())) return;
    onAdd(files.map((file, index) => ({ ...file, name: texts[index].name.trim(), description: texts[index].description.trim() || null })));
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      title={words.form.add(files.length)}
      footer={
        <>
          <Button onClick={onClose}>{common.cancel}</Button>
          <Button variant="solid" type="submit" form="title-files">{words.form.add(files.length)}</Button>
        </>
      }
    >
      <form id="title-files" noValidate className="space-y-8" onSubmit={add}>
        {refused.length > 0 && <Notice tone="danger">{refused.map((line, index) => <p key={index}>{line}</p>)}</Notice>}
        {files.map(({ file, fileName }, index) => (
          <fieldset key={index} className="min-w-0 space-y-4">
            <legend className="mb-3 max-w-full break-words text-ui-sm tabular-nums text-st-fg-2">{words.form.file(fileName, fileSize(file.size))}</legend>
            <Field label={words.form.name} error={checked && !texts[index].name.trim() && words.form.needsName}>
              <Input autoFocus={index === 0} autoComplete="off" maxLength={SPACE_LIMITS.fileNameLength} value={texts[index].name} onChange={(event) => write(index, { name: event.target.value })} />
            </Field>
            <Field label={words.form.description}>
              <Textarea rows={2} maxLength={SPACE_LIMITS.fileDescriptionLength} value={texts[index].description} onChange={(event) => write(index, { description: event.target.value })} />
            </Field>
          </fieldset>
        ))}
      </form>
    </Dialog>
  );
}
