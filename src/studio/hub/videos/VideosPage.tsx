import React, { useEffect, useState } from 'react';
import { useDraftWorkspaceContext } from '../../../contexts/DraftWorkspaceContext';
import { hubVideos } from '../../copy/hubVideos';
import { ButtonLink } from '../../ui';
import { ChannelPage } from '../ChannelPage';
import { ADD_VIDEOS } from '../nav';
import { isPublished } from '../uploads/draftStatus';
import { draftAddress } from '../uploads/useOpenDraft';
import { ChannelVideos } from './ChannelVideos';

/** The videos of the chosen channel. `?highlight=12` opens one of them. */
export default function VideosPage() {
  // The empty page has its own button to add videos: one of them is enough.
  const [empty, setEmpty] = useState(false);
  return (
    <ChannelPage
      title={hubVideos.title}
      actions={(
        <>
          <DraftsLink />
          {!empty && <ButtonLink variant="primary" to={ADD_VIDEOS}>{hubVideos.add}</ButtonLink>}
        </>
      )}
    >
      {(channel) => <ChannelVideos channel={channel} onEmpty={setEmpty} />}
    </ChannelPage>
  );
}

/** The way to the videos still being prepared, when there are any. The only one opens at once. */
function DraftsLink() {
  const workspace = useDraftWorkspaceContext();
  const activate = workspace?.activate;
  useEffect(() => { activate?.(); }, [activate]);
  const drafts = workspace?.items.filter((draft) => !isPublished(draft)) ?? [];
  if (drafts.length === 0) return null;
  return <ButtonLink to={(drafts.length === 1 && draftAddress(drafts[0])) || ADD_VIDEOS}>{hubVideos.drafts(drafts.length)}</ButtonLink>;
}
