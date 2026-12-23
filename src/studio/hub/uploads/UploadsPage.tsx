import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useChannelSelection } from '../../../contexts/ChannelSelectionContext';
import { useDraftWorkspaceContext } from '../../../contexts/DraftWorkspaceContext';
import { useUploadQueueContext } from '../../../contexts/UploadQueueContext';
import type { DraftWorkspaceApi } from '../../../hooks/useDraftWorkspace';
import { hub } from '../../copy/hub';
import { hubUploads } from '../../copy/hubUploads';
import { PageArea } from '../../shell/AppFrame';
import PageLoading from '../../shell/PageLoading';
import { ButtonLink, EmptyState, LoadError, Page, PageHeader } from '../../ui';
import { CREATE_CHANNEL } from '../nav';
import { Drafts } from './Drafts';

/** Adding videos: drop the files, fill in the details while they upload, publish. */
export default function UploadsPage() {
  const workspace = useDraftWorkspaceContext();
  return (
    <PageArea>
      <Page>{workspace ? <Uploads workspace={workspace} /> : <Waiting />}</Page>
    </PageArea>
  );
}

const Waiting = () => <><PageHeader title={hubUploads.title} /><PageLoading /></>;

/** A video needs a channel to go to. Without one, the drafts that exist still open. */
function Uploads({ workspace }: { workspace: DraftWorkspaceApi }) {
  const queue = useUploadQueueContext();
  const { channels, selectedChannel, isLoading, isError, retry } = useChannelSelection();
  const { draftId } = useParams();
  const { activate } = workspace;
  useEffect(() => { activate(); }, [activate]);

  const failed = isError && !selectedChannel && <LoadError onRetry={retry} className="mb-6">{hub.channel.failed}</LoadError>;
  const nothing = !draftId && workspace.hydrated && workspace.items.length === 0 && !queue.entries.some(({ creatorDraft }) => !creatorDraft);
  if (nothing && !selectedChannel) {
    if (failed) return <><PageHeader title={hubUploads.title} />{failed}</>;
    if (isLoading || channels.length > 0) return <Waiting />;
    return (
      <>
        <PageHeader title={hubUploads.title} />
        <EmptyState title={hub.noChannel} action={<ButtonLink variant="primary" to={CREATE_CHANNEL}>{hub.createChannel}</ButtonLink>} />
      </>
    );
  }
  return <>{failed}<Drafts workspace={workspace} queue={queue} channelId={selectedChannel ? Number(selectedChannel.id) : null} /></>;
}
