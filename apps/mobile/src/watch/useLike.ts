import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMember, useWhenSignedIn } from '../auth/session';
import { copy } from '../copy';
import { api } from '../lib/client';
import { haptics } from '../lib/haptics';
import { toast } from '../ui';

interface Counted { likes_count?: number }

/** A like shows at once, with its number, and goes back if it is refused. */
export function useLike(id: string) {
  const queryClient = useQueryClient();
  const whenSignedIn = useWhenSignedIn();
  const state = ['like', id];
  const video = ['video', id];
  const { data: liked = false } = useQuery({ queryKey: state, queryFn: () => api.engagement.likeStatus(id), enabled: useMember() && Boolean(id) });
  const setCount = (next: (now: number) => number) => queryClient.setQueryData<Counted>(video, (old) => old && { ...old, likes_count: Math.max(0, next(old.likes_count ?? 0)) });
  const change = useMutation({
    mutationFn: () => api.engagement.toggleLike(id),
    onMutate: async () => {
      await Promise.all([state, video].map((queryKey) => queryClient.cancelQueries({ queryKey })));
      const before = { liked: queryClient.getQueryData<boolean>(state) ?? false, video: queryClient.getQueryData<Counted>(video) };
      if (before.liked) haptics.light(); else haptics.success();
      queryClient.setQueryData(state, !before.liked);
      setCount((now) => now + (before.liked ? -1 : 1));
      return before;
    },
    onError: (_error, _none, before) => {
      if (before) { queryClient.setQueryData(state, before.liked); queryClient.setQueryData(video, before.video); }
      toast(copy.watch.likeFailed);
    },
    // The answer says how many. The video is not read again: its own number comes later.
    onSuccess: ({ data }) => {
      const count = data?.likesCount ?? data?.likes_count;
      const on = data?.isLiked ?? data?.liked;
      if (typeof count === 'number') setCount(() => count);
      if (typeof on === 'boolean') queryClient.setQueryData(state, on);
    },
  });
  return { liked, toggle: () => whenSignedIn(() => { if (!change.isPending) change.mutate(); }) };
}
