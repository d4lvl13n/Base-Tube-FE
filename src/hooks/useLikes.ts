import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getVideoLikeStatus, toggleVideoLike } from '../api/video';
import type { LikeStatusResponse } from '../types/like';
import type { Video } from '../types/video';
import { queryKeys } from '../utils/queryKeys';

/** Whether the person likes a video, and the way to change it: it shows at once and comes back if the server refuses. */
export function useLikes(videoId: string, { member }: { member: boolean }) {
  const client = useQueryClient();
  const statusKey = ['videoLike', videoId];
  const videoKey = queryKeys.video.byId(videoId);
  const { data } = useQuery({ queryKey: statusKey, queryFn: () => getVideoLikeStatus(videoId), enabled: member && Boolean(videoId) });
  const isLiked = member && (data?.data.isLiked ?? false);

  const write = (liked: boolean, count: (before: number) => number) => {
    client.setQueryData<LikeStatusResponse>(statusKey, { success: true, data: { isLiked: liked } });
    client.setQueryData<Video>(videoKey, (video) => video && { ...video, likes_count: Math.max(0, count(video.likes_count ?? 0)) });
  };
  const toggle = useMutation({
    mutationFn: () => toggleVideoLike(videoId),
    onMutate: async () => {
      await Promise.all([client.cancelQueries({ queryKey: statusKey }), client.cancelQueries({ queryKey: videoKey })]);
      const before = { status: client.getQueryData(statusKey), video: client.getQueryData(videoKey) };
      write(!isLiked, (count) => count + (isLiked ? -1 : 1));
      return before;
    },
    onError: (_error, _nothing, before) => {
      client.setQueryData(statusKey, before?.status);
      client.setQueryData(videoKey, before?.video);
    },
    onSuccess: ({ data: result }) => write(result.isLiked, () => result.likesCount),
  });
  return { isLiked, toggle };
}
