import React from 'react';
import { useLocation } from 'react-router-dom';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { helpTopics, shortcuts } from '../copy/help';
import { shell } from '../copy/shell';
import { tips } from '../copy/tips';
import { replayTips } from '../tips/store';
import { Button, Kbd, Sheet, toast } from '../ui';
import { commandKey } from './keys';

const topicFor = (pathname: string) =>
  helpTopics[pathname] ?? helpTopics[Object.keys(helpTopics).find((path) => pathname.startsWith(path)) ?? '/ai-thumbnails/generate'];

/** Help for the page a person is on, and the keys that work there. */
export function HelpSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const topic = topicFor(useLocation().pathname);
  const account = useStudioAccount();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={topic.title}>
      <ul className="list-disc space-y-2.5 pl-4 text-ui text-st-fg-2 marker:text-st-fg-3">{topic.tips.map((line) => <li key={line}>{line}</li>)}</ul>
      {account !== 'anonymous' && (
        <Button className="mt-5" onClick={() => { replayTips(account); onOpenChange(false); toast.success(tips.replayed); }}>{tips.replay}</Button>
      )}
      <div className="coarse:hidden">
        <h3 className="mt-7 text-ui-sm font-medium text-st-fg">{shell.help.shortcuts}</h3>
        <dl className="mt-1 divide-y divide-st-line">
          {shortcuts.map(({ keys, does }) => (
            <div key={keys} className="flex items-center justify-between gap-4 py-2 text-ui-sm">
              <dt className="order-last"><Kbd>{keys.replace('mod', commandKey)}</Kbd><span className="sr-only">{keys.replace('mod', commandKey)}</span></dt>
              <dd className="text-st-fg-2">{does}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Sheet>
  );
}
