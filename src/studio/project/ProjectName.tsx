import React, { useState } from 'react';
import { project as text } from '../copy/project';
import { cn, fieldClass } from '../ui';
import { useWorkspace } from './useWorkspace';

const MAX = 200;

/** The project's name, changed where it is read: Enter or leaving saves, Escape gives it back. */
export function ProjectName() {
  const { data, project, run } = useWorkspace();
  const [typed, setTyped] = useState<string | null>(null);
  const save = () => {
    const name = typed?.trim();
    setTyped(null);
    if (name && name !== data.name) void run(() => project.save({ name }));
  };
  if (typed !== null) {
    return (
      <input
        autoFocus
        aria-label={text.name}
        maxLength={MAX}
        value={typed}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === 'Enter') { event.preventDefault(); save(); }
          if (event.key === 'Escape') { event.stopPropagation(); setTyped(null); }
        }}
        className={cn(fieldClass, 'h-8 min-w-0 flex-1 px-2 font-medium sm:max-w-md')}
      />
    );
  }
  return (
    <h1 className="min-w-0">
      <button type="button" title={data.name} aria-label={`${text.rename}: ${data.name}`} onClick={() => setTyped(data.name)} className="block h-8 max-w-full truncate rounded-lg px-2 text-left text-ui font-medium text-st-fg transition-colors duration-150 hover:bg-st-fill">
        {data.name}
      </button>
    </h1>
  );
}

/** Whether what is typed is safe. */
export function SaveState() {
  const { project } = useWorkspace();
  if (project.saveError) return null;
  const { save } = text;
  return <p role="status" className="shrink-0 text-ui-sm text-st-fg-3 max-sm:sr-only">{project.saving ? save.saving : project.dirty ? save.waiting : save.saved}</p>;
}
