import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { listCreatorContactConsents, withdrawCreatorContactConsent, type CreatorContactConsent } from '../../../api/creatorContactConsents';
import { PASSES_PRIVACY_ANCHOR } from '../../../constants/passConsent';
import { profile } from '../../copy/profile';
import { Button, InfoTip, LoadError, toast } from '../../ui';

const text = profile.contact;
const KEY = ['creator-contact-consents'];
const nameOf = ({ channelName, creatorName }: CreatorContactConsent) => channelName || creatorName || text.unnamed;

/** The creators the person allowed to email them when buying a pass, and the way to stop each one. */
export function CreatorContacts() {
  const client = useQueryClient();
  const { data, isError, isFetching, refetch } = useQuery({ queryKey: KEY, queryFn: listCreatorContactConsents, retry: false, staleTime: 60_000 });
  const stop = useMutation({
    mutationFn: (creator: CreatorContactConsent) => withdrawCreatorContactConsent(creator.creatorUserId),
    onSuccess: (_, creator) => {
      client.setQueryData<CreatorContactConsent[] | null>(KEY, (before) => before?.filter(({ creatorUserId }) => creatorUserId !== creator.creatorUserId));
      toast.success(text.withdrawn(nameOf(creator)));
    },
    onError: (_, creator) => toast.error(text.notWithdrawn(nameOf(creator))),
  });
  if (isError && !data) return <LoadError className="mt-12" retrying={isFetching} onRetry={() => void refetch()}>{text.failed}</LoadError>;
  if (!data?.length) return null;
  return (
    <section aria-labelledby="creator-contacts" className="mt-12 max-w-2xl">
      <div className="mb-2 flex items-center gap-1.5">
        <h2 id="creator-contacts" className="text-title font-semibold text-st-fg">{text.title}</h2>
        <InfoTip label={text.title}>
          {text.info} <Link to={PASSES_PRIVACY_ANCHOR} className="font-medium text-st-fg underline underline-offset-2">{text.policy}</Link>
        </InfoTip>
      </div>
      <ul className="divide-y divide-st-line">
        {data.map((creator) => {
          const name = nameOf(creator);
          return (
            <li key={creator.creatorUserId} className="flex items-center justify-between gap-4 py-2.5">
              <span className="min-w-0 truncate text-ui text-st-fg">{name}</span>
              <Button size="sm" aria-label={text.withdrawFrom(name)} loading={stop.isPending && stop.variables.creatorUserId === creator.creatorUserId} onClick={() => stop.mutate(creator)}>{text.withdraw}</Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
