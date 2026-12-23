import React, { useState } from 'react';
import type { ApiKeyView } from '../../../api/apiKeys';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import { useRevokeApiKey } from '../../../hooks/useApiKeys';
import { plainApiError } from '../../../utils/plainApiError';
import { hubApi as words } from '../../copy/hubApi';
import { timeAgo } from '../../time';
import { Badge, Button, ConfirmDialog, Disclosure, Table, type TableColumn } from '../../ui';

const permissions = ({ scopes }: ApiKeyView) => scopes.map((scope) => words.scopes[scope]?.short ?? scope).join(', ');

/** A key's name, and its first letters to recognize it in a tool. */
function KeyName({ apiKey: { name, prefix, status } }: { apiKey: ApiKeyView }) {
  return (
    <>
      <span className="flex items-center gap-2">
        <span className="truncate font-medium text-st-fg">{name}</span>
        {status !== 'active' && <Badge>{words.states[status]}</Badge>}
      </span>
      <span className="block truncate font-mono text-ui-xs text-st-fg-3">{prefix}…</span>
    </>
  );
}

const NAME: TableColumn<ApiKeyView> = { key: 'name', header: words.name, cell: (apiKey) => <KeyName apiKey={apiKey} /> };
const PERMISSIONS: TableColumn<ApiKeyView> = { key: 'permissions', header: words.permissions, from: 'md', cell: permissions };
const LAST_USED: TableColumn<ApiKeyView> = { key: 'lastUsed', header: words.lastUsed, from: 'sm', cell: ({ lastUsedAt }) => (lastUsedAt ? timeAgo(lastUsedAt) : words.never) };
const idOf = ({ id }: ApiKeyView) => id;

/** The keys that work, then the ones that no longer do. */
export function KeyLists({ keys }: { keys: readonly ApiKeyView[] }) {
  const { channels } = useChannelSelection();
  const revoke = useRevokeApiKey();
  const [revoking, setRevoking] = useState<ApiKeyView | null>(null);
  // The question keeps its name while it closes.
  const [asked, setAsked] = useState<ApiKeyView | null>(null);
  const ask = (apiKey: ApiKeyView) => { setAsked(apiKey); setRevoking(apiKey); };
  const channelName = (id: number | null) => (id === null ? words.allChannels : channels.find((channel) => Number(channel.id) === id)?.name ?? words.unknownChannel(id));

  const channel: TableColumn<ApiKeyView> = { key: 'channel', header: words.channel, from: 'lg', cell: ({ channelId }) => channelName(channelId) };
  const action: TableColumn<ApiKeyView> = {
    key: 'action',
    header: words.actions,
    hideHeader: true,
    align: 'end',
    cell: (apiKey) => <Button size="sm" aria-label={words.revokeThis(apiKey.name)} onClick={() => ask(apiKey)}>{words.revoke}</Button>,
  };
  const active = keys.filter(({ status }) => status === 'active');
  const ended = keys.filter(({ status }) => status !== 'active');
  return (
    <>
      {active.length > 0 && <Table className="-mx-3 w-[calc(100%+1.5rem)]" label={words.keys} columns={[NAME, PERMISSIONS, channel, LAST_USED, action]} rows={active} rowKey={idOf} />}
      {ended.length > 0 && (
        <Disclosure summary={words.ended} value={ended.length}>
          <Table label={words.ended} columns={[NAME, PERMISSIONS, channel, LAST_USED]} rows={ended} rowKey={idOf} />
        </Disclosure>
      )}
      <ConfirmDialog
        open={revoking !== null}
        onOpenChange={(open) => { if (!open) setRevoking(null); }}
        title={words.revokeTitle(asked?.name ?? '')}
        description={words.revokeWarning}
        action={words.revokeAction}
        onConfirm={() => revoke.mutateAsync(revoking!.id)}
        failed={(error) => plainApiError(error, words.revokeFailed).message}
      />
    </>
  );
}

/** The list before it is loaded, with the same columns. */
export const KeysSkeleton = () => (
  <Table className="-mx-3 w-[calc(100%+1.5rem)]" label={words.keys} columns={[NAME, PERMISSIONS, LAST_USED]} rows={[]} rowKey={idOf} loading={4} />
);
