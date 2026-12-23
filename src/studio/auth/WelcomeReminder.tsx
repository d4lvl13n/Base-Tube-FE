import React from 'react';
import { auth } from '../copy/auth';
import { Button } from '../ui';

export interface WelcomeReminderProps { credits: number; onClaim: () => void; onDismiss: () => void }

/** The welcome credits were not added after a sign-up: the way to ask for them again. */
export default function WelcomeReminder({ credits, onClaim, onDismiss }: WelcomeReminderProps) {
  return (
    <section
      aria-label={auth.reminder.label}
      className="studio fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-st-toast mx-auto max-w-md rounded-xl bg-st-overlay p-4 shadow-st-float max-sm:bottom-20"
    >
      <p className="text-ui font-medium text-st-fg">{auth.reminder.title}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="solid" onClick={onClaim}>{auth.reminder.claim(credits)}</Button>
        <Button size="sm" variant="ghost" onClick={onDismiss}>{auth.reminder.dismiss}</Button>
      </div>
    </section>
  );
}
