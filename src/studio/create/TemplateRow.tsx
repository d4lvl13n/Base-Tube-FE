import React, { useState } from 'react';
import { Button, Skeleton } from '../ui';
import { brief as text } from '../copy/brief';
import { TemplateCard, TemplateSheet } from '../brief/TemplateSheet';
import { useStudioTemplates, variedTemplates, type StudioTemplate } from '../brief/templates';

const SHOWN = 8;

/** Real thumbnails to start from. Hidden when they cannot be read: the box above works without them. */
export function TemplateRow({ onUse }: { onUse: (template: StudioTemplate) => void }) {
  const library = useStudioTemplates();
  const [open, setOpen] = useState(false);
  if (library.isError || (library.data && !library.data.templates.length)) return null;
  const templates = library.data ? variedTemplates(library.data.templates, SHOWN) : null;
  const use = (template: StudioTemplate) => { setOpen(false); onUse(template); };
  return (
    <section aria-label={text.templates}>
      <div className="mb-3 flex min-h-8 items-center justify-between gap-4">
        <h2 className="text-ui font-semibold text-st-fg">{text.templates}</h2>
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)} className="-mr-2.5">{text.browseTemplates}</Button>
      </div>
      <ul aria-busy={!templates} className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {templates
          ? templates.map((template) => <li key={template.id}><TemplateCard template={template} width={640} onUse={use} /></li>)
          : Array.from({ length: SHOWN }, (_, index) => <li key={index}><Skeleton className="aspect-video rounded-lg" /></li>)}
      </ul>
      <TemplateSheet open={open} onOpenChange={setOpen} onUse={use} />
    </section>
  );
}
