import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { common } from '../../copy/common';
import { hubChannels } from '../../copy/hubChannels';
import { Button, Notice } from '../../ui';
import { readAnswer, withoutAnswer } from './youtubeTrip';

const text = hubChannels.youtube;

/** What YouTube answered, on the page the creator comes back to. */
export function YouTubeAnswerNotice({ className }: { className?: string }) {
  const [params, setParams] = useSearchParams();
  const answer = readAnswer(params);
  if (!answer) return null;
  return (
    <Notice
      tone={answer.linked ? 'success' : 'danger'}
      title={answer.linked ? text.connected : text.notConnected}
      className={className}
      action={<Button size="sm" variant="ghost" onClick={() => setParams(withoutAnswer(params), { replace: true })}>{common.close}</Button>}
    >
      <p>{answer.linked ? text.connectedBody : text.refused[answer.code] ?? text.refusedOther}</p>
    </Notice>
  );
}
