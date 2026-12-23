import React, { useEffect } from 'react';
import '@fontsource-variable/geist/index.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useYouTubeAuth } from '../../../../hooks/useYouTubeAuth';
import { hub } from '../../../copy/hub';
import { hubChannels } from '../../../copy/hubChannels';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, ButtonLink, Notice, Working } from '../../../ui';
import '../../../ui/studio.css';
import { usePageTitle } from '../../../usePageTitle';
import { CHANNELS } from '../../channels/addresses';
import { ConnectionEffect } from './ConnectionEffect';
import { useConnectYouTube } from './useConnectYouTube';

const words = hubCreatePass.youtubeReturn;
const text = hubChannels.youtube;
const CREATE_PASS = '/creator-hub/create-content-pass';

/** Where Google sends the creator back. A connected channel goes straight on to the pass; a refusal says why. */
export default function YouTubeReturnPage() {
  const [params] = useSearchParams();
  const failure = params.get('ytError');
  usePageTitle(failure ? text.notConnected : words.title, hub.product);
  return (
    <div className="studio grid min-h-dvh place-items-center bg-st-shell px-5">
      <main className="w-full max-w-md py-16">
        {failure ? <Refused code={failure} /> : <Finishing />}
      </main>
    </div>
  );
}

/** Once the channel's state is known, connected or not: the next page asks again if it is not. */
function Finishing() {
  const navigate = useNavigate();
  const { status } = useYouTubeAuth();
  useEffect(() => {
    if (status === 'linked' || status === 'unlinked') navigate(CREATE_PASS, { replace: true });
  }, [status, navigate]);
  return <p role="status" className="text-center text-ui"><Working>{words.waiting}</Working></p>;
}

function Refused({ code }: { code: string }) {
  const { connect, opening, failed } = useConnectYouTube();
  return (
    <>
      <h1 className="text-display font-semibold text-st-fg">{text.notConnected}</h1>
      <Notice tone="danger" className="mt-5"><p>{text.refused[code] ?? text.refusedOther}</p></Notice>
      <div className="mt-5 text-ui text-st-fg-2"><ConnectionEffect /></div>
      {failed && <p role="alert" className="mt-3 text-ui-sm text-st-danger-fg">{text.didNotOpen}</p>}
      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="solid" loading={opening} onClick={connect}>{words.retry}</Button>
        {/* An expired connection always comes back here, also when it was started from a channel's settings. */}
        <ButtonLink to={CREATE_PASS}>{words.toPass}</ButtonLink>
        <ButtonLink to={CHANNELS}>{words.toChannels}</ButtonLink>
      </div>
    </>
  );
}
