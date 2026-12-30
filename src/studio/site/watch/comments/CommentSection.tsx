import React from 'react';
import { useComments, type CommentOrder } from '../../../../hooks/useComments';
import { useMyId } from '../../../../hooks/useMyId';
import { useMyProfile } from '../../../../hooks/useProfileData';
import { useSignedInAction } from '../../../../hooks/useSignedInAction';
import { plainApiError } from '../../../../utils/plainApiError';
import { watch } from '../../../copy/watch';
import { useSession } from '../../../shell/useSession';
import { Avatar, Button, LoadError, Segmented, Skeleton } from '../../../ui';
import { useUrlState } from '../../../useUrlState';
import { More, several } from '../../Grid';
import { Composer } from './Composer';
import { Thread } from './CommentItem';

const words = watch.comments;
const ORDERS = ['latest', 'top'] as const satisfies readonly CommentOrder[];

/** What people say about a video, and the place to join in. */
export function CommentSection({ videoId, owner }: { videoId: string; owner: boolean }) {
  const [order, setOrder] = useUrlState<CommentOrder>('order', 'latest', ORDERS);
  const comments = useComments(videoId, order);
  const { threads, data, isPending, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage, fetchNextPage, refetch, add } = comments;
  const me = useMyId();
  const member = useSession() === 'member';

  const send = async (content: string, parentId?: number) => {
    try {
      await add.mutateAsync({ content, parentId });
    } catch (failure) {
      // Our team can stop an account from commenting for a while.
      throw new Error(plainApiError(failure, words.notSent, { serverText: false }).status === 403 ? words.muted : words.notSent);
    }
  };

  return (
    <>
      {member ? <Mine onSend={send} /> : <SignIn />}
      {threads.length > 1 && <div className="mt-6"><Segmented size="sm" label={words.order} value={order} onChange={setOrder} options={ORDERS.map((value) => ({ value, label: words.orders[value] }))} /></div>}
      {isPending ? <div className="mt-8 space-y-7">{several(3, () => <CommentSkeleton />)}</div>
        : !data ? <LoadError className="mt-6" retrying={isFetching} onRetry={() => void refetch()}>{words.failed}</LoadError>
          : (
            <>
              {threads.length > 0 && <ul className="mt-6 space-y-6">{threads.map(({ comment, replies }) => <Thread key={comment.id} comment={comment} replies={replies} me={me} owner={owner} comments={comments} onReply={send} />)}</ul>}
              <More hasMore={hasNextPage} loading={isFetchingNextPage} failed={isFetchNextPageError} error={words.moreFailed} onMore={() => void fetchNextPage()} />
            </>
          )}
    </>
  );
}

/** The person's own picture, beside the line they write in. */
export function Mine({ label = words.add, action = words.send, onSend }: { label?: string; action?: string; onSend: (content: string) => Promise<void> }) {
  const { data: profile } = useMyProfile();
  return (
    <div className="flex gap-3">
      <Avatar src={profile?.profile_image_url} name={profile?.username ?? ''} className="mt-0.5 size-8" />
      <Composer label={label} action={action} onSend={onSend} />
    </div>
  );
}

function SignIn() {
  const whenSignedIn = useSignedInAction();
  return <Button onClick={() => whenSignedIn(() => undefined)}>{words.signIn}</Button>;
}

export const CommentSkeleton = () => (
  <div aria-hidden="true" className="flex gap-3"><Skeleton className="size-8 shrink-0 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-3/4" /></div></div>
);
