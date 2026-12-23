import React, { useId } from 'react';

/** One subject of a settings section. */
export function Block({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h3 id={id} className="mb-3 text-title font-semibold text-st-fg">{title}</h3>
      {children}
    </section>
  );
}
