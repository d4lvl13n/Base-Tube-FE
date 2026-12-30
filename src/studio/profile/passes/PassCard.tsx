import React from 'react';
import { Link } from 'react-router-dom';
import type { Pass } from '../../../types/pass';
import { pass as space } from '../../copy/pass';
import { profile } from '../../copy/profile';
import { passImage, publicPassPath } from '../../pass';
import { shortDay } from '../../time';
import { ButtonLink, Thumb } from '../../ui';

const text = profile.passes;

export const passTitle = (pass: Pass): string => pass.title || text.untitled;

/** When the pass can be sold again. Nothing while it waits to be claimed: the claim says it. */
function resaleDay({ resale_eligibility: resale }: Pass): string | null {
  if (!resale || resale.eligible || resale.blockedBy === 'NOT_CLAIMED' || !resale.eligibleAt) return null;
  const day = shortDay(resale.eligibleAt);
  return resale.opensEarlierIfSoldOut ? text.resellFromOrSoldOut(day) : text.resellFrom(day);
}

/** A pass the person owns: all of the card opens what it gives access to. */
export function PassCard({ pass }: { pass: Pass }) {
  const title = passTitle(pass);
  const resale = resaleDay(pass);
  const { member_number: number, progress } = pass;
  const facts = [number ? space.watch.member(number) : null, progress?.finished ? space.watch.progress(progress.finished, progress.total) : null].filter((fact): fact is string => fact !== null);
  return (
    <li className="relative min-w-0">
      <Thumb src={passImage(pass)} alt="" />
      <div className="mt-2.5 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Link
            to={`/watch/${pass.id}`}
            className="line-clamp-2 break-words font-medium text-st-fg after:absolute after:-inset-1.5 after:rounded-xl after:content-[''] focus-visible:!outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-st-focus"
          >
            {title}
          </Link>
          {pass.channel?.name && <p className="mt-0.5 truncate text-ui-sm text-st-fg-2">{pass.channel.name}</p>}
          {facts.length > 0 && <p className="mt-0.5 flex flex-wrap gap-x-3 text-ui-sm tabular-nums text-st-fg-2">{facts.map((fact) => <span key={fact}>{fact}</span>)}</p>}
          {resale && <p className="mt-0.5 text-ui-sm text-st-fg-2">{resale}</p>}
        </div>
        {pass.resale_eligibility?.eligible && <ButtonLink size="sm" to={publicPassPath(pass)} aria-label={text.resellThis(title)} className="relative z-10">{text.resell}</ButtonLink>}
      </div>
    </li>
  );
}
