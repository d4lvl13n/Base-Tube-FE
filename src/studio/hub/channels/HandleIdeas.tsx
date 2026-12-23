import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHandleSuggestions } from '../../../api/channel';
import { descriptionToPlainText } from '../../../utils/descriptionText';
import { stripHandleSuffix } from '../../../utils/handleUtils';
import { common } from '../../copy/common';
import { hubChannels } from '../../copy/hubChannels';
import { Button, Skeleton } from '../../ui';

const text = hubChannels.ideas;

/** Free handles close to the channel's name. One click takes one. */
export function HandleIdeas({ name, description, disabled, onPick }: { name: string; description: string; disabled: boolean; onPick: (handle: string) => void }) {
  const { data: ideas, isFetching, refetch } = useQuery({
    queryKey: ['handleIdeas', name],
    queryFn: async () => {
      const { success, suggestions } = await getHandleSuggestions(name, { type: 'channel', description: descriptionToPlainText(description) });
      if (!success || !suggestions) throw new Error(text.failed);
      return Array.from(new Set(suggestions.map(stripHandleSuffix)));
    },
    staleTime: Infinity,
    retry: false,
  });
  if (isFetching) return <div aria-busy="true" className="flex flex-wrap gap-2">{['w-28', 'w-24', 'w-32'].map((width) => <Skeleton key={width} className={`h-8 rounded-lg coarse:h-10 ${width}`} />)}</div>;
  if (!ideas) {
    return (
      <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ui-sm text-st-fg-2">
        {text.failed}
        <Button size="sm" disabled={disabled} onClick={() => void refetch()}>{common.retry}</Button>
      </p>
    );
  }
  if (!ideas.length) return <p role="status" className="text-ui-sm text-st-fg-2">{text.none}</p>;
  return (
    <div role="group" aria-label={text.label} className="flex flex-wrap gap-2">
      {ideas.map((idea) => <Button key={idea} size="sm" disabled={disabled} onClick={() => onPick(idea)}>{idea}</Button>)}
    </div>
  );
}
