import React from 'react';

/** One answer to a question with few answers. The whole line is the target. */
export function Choice({ name, checked, onChange, badge, children }: { name: string; checked: boolean; onChange: () => void; badge?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg bg-st-fill px-3 py-2 text-ui text-st-fg transition-colors duration-150 hover:bg-st-fill-hover has-[:checked]:bg-st-fill-active">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="grid size-4 shrink-0 cursor-pointer appearance-none place-items-center rounded-full border border-st-line-strong bg-st-fill before:size-1.5 before:rounded-full before:bg-st-shell before:opacity-0 before:content-[''] checked:border-st-fg checked:bg-st-fg checked:before:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-st-focus"
      />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">{children}</span>
      {badge}
    </label>
  );
}

/** A question and its answers, read as one group. */
export function Question({ title, info, children }: { title: string; info?: React.ReactNode; children: React.ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 flex items-center gap-1.5 text-ui font-medium text-st-fg">{title}{info}</legend>
      <div className="grid gap-2">{children}</div>
    </fieldset>
  );
}
