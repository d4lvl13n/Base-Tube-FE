import React, { useState } from 'react';
import { Download, LayoutTemplate, MoreHorizontal, SquareStack } from 'lucide-react';
import { common } from '../copy/common';
import { compose } from '../copy/compose';
import { Button, ButtonLink, Dialog, Field, IconButton, Input, Menu, MenuItem } from '../ui';
import { LIMITS, threeLabel } from './model';
import type { Composition } from './useComposition';

/** The name of the work and what can be done with it now: save it, then download it or open its project. */
export function ComposeHeader({ composition }: { composition: Composition }) {
  const { design, version, dirty, complete, name, setName, variants, currentTemplate, projectId, composed, preview, busy, save, download } = composition;
  const [naming, setNaming] = useState(false);
  const ready = complete && !preview.error && (!busy || busy === 'save');
  const clean = Boolean(version) && !dirty;
  return (
    <header className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      {version ? (
        <h1 className="min-w-0 truncate text-display font-semibold leading-10 text-st-fg">{name.trim() || compose.title}</h1>
      ) : (
        <>
          <h1 className="sr-only">{compose.title}</h1>
          <input
            aria-label={compose.projectName}
            value={name}
            maxLength={LIMITS.projectName}
            placeholder={design.title.text.trim() || compose.projectName}
            onChange={(event) => setName(event.target.value)}
            className="-mx-2 h-10 min-w-0 flex-1 basis-56 truncate rounded-lg bg-transparent px-2 text-display font-semibold text-st-fg outline-none transition-colors duration-150 placeholder:text-st-fg-3 hover:bg-st-fill focus:bg-st-fill focus:shadow-[inset_0_0_0_1px_rgb(var(--st-focus)/0.75)] coarse:h-11"
          />
        </>
      )}
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {clean ? (
          <>
            {composed && (
              <Menu label={compose.more} trigger={<IconButton label={compose.more}><MoreHorizontal aria-hidden="true" /></IconButton>}>
                {variants && <MenuItem icon={<SquareStack aria-hidden="true" />} disabled={!ready} onSelect={() => save(true)}>{threeLabel(design)}</MenuItem>}
                {currentTemplate
                  ? <MenuItem icon={<LayoutTemplate aria-hidden="true" />} disabled onSelect={() => undefined}>{compose.savedAsTemplate(currentTemplate.name)}</MenuItem>
                  : <MenuItem icon={<LayoutTemplate aria-hidden="true" />} disabled={Boolean(busy)} onSelect={() => setNaming(true)}>{compose.saveTemplate}</MenuItem>}
              </Menu>
            )}
            {projectId && <ButtonLink to={`/ai-thumbnails/projects/${projectId}?version=${version}`} className="flex-1 sm:flex-none">{compose.openProject}</ButtonLink>}
            <Button variant="solid" loading={busy === 'export'} disabled={Boolean(busy)} onClick={download} className="flex-1 sm:flex-none"><Download aria-hidden="true" />{common.download}</Button>
          </>
        ) : (
          <>
            {variants && complete && <Button disabled={!ready || Boolean(busy)} onClick={() => save(true)} className="flex-1 sm:flex-none">{threeLabel(design)}</Button>}
            <Button variant="solid" disabled={!ready} loading={busy === 'save'} onClick={() => save(false)} className="flex-1 sm:flex-none">{version ? compose.saveVersion : compose.save}</Button>
          </>
        )}
      </div>
      <TemplateDialog composition={composition} open={naming} onClose={() => setNaming(false)} />
    </header>
  );
}

function TemplateDialog({ composition, open, onClose }: { composition: Composition; open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState('');
  const { busy, saveTemplate, failure } = composition;
  const saving = busy === 'template';
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await saveTemplate(title)) { setTitle(''); onClose(); }
  };
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }} size="sm" locked={saving} title={compose.saveTemplate}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={compose.templateName} error={failure?.text}>
          <Input maxLength={LIMITS.templateName} value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Button type="submit" variant="solid" block loading={saving} disabled={!title.trim()}>{common.save}</Button>
      </form>
    </Dialog>
  );
}
