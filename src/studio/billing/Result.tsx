import React from 'react';

export interface ResultProps {
  mark?: React.ReactNode;
  title: string;
  lead?: React.ReactNode;
  text?: React.ReactNode;
  footnote?: string;
  actions: React.ReactNode;
}

/** One result, alone on the page: a mark, a title, a line, the way on. */
export function Result({ mark, title, lead, text, footnote, actions }: ResultProps) {
  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center pt-[14vh] text-center">
      <div className="mb-5 grid h-7 place-items-center">{mark}</div>
      <h1 className="text-display font-semibold text-st-fg">{title}</h1>
      <div role="status" className="mt-2 space-y-2 text-ui text-st-fg-2">
        {lead && <p className="text-st-fg">{lead}</p>}
        {text && <p>{text}</p>}
      </div>
      <div className="mt-8 flex w-full flex-col justify-center gap-2 sm:w-auto sm:flex-row">{actions}</div>
      {footnote && <p className="mt-8 max-w-full truncate text-ui-xs text-st-fg-3">{footnote}</p>}
    </section>
  );
}
