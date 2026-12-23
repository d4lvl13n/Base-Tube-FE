import { useMemo } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as commentsApi from '../api/comment';
import type { Comment } from '../types/comment';

const PAGE = 30;
export type CommentOrder = 'latest' | 'top';

export interface CommentReply {
  comment: Comment;
  /** Who it answers, when that is not the first comment of the thread. */
  to?: string;
}
/** A comment and everything answered under it, the oldest answer first. */
export interface CommentThread {
  comment: Comment;
  replies: CommentReply[];
}

/**
 * The server sends comments and answers in one flat list, page by page. An answer can arrive before
 * the comment it belongs to: it waits, and stands alone only once everything is read (`complete`)
 * and its comment is not there: it was deleted.
 */
export function threadsOf(list: readonly Comment[], complete: boolean): CommentThread[] {
  const byId = new Map(list.map((comment) => [comment.id, comment]));
  const threads = new Map<number, CommentThread>();
  const firstOf = (comment: Comment): Comment | null => {
    let at = comment;
    for (let steps = 0; at.parent_id && steps < list.length; steps += 1) {
      const parent = byId.get(at.parent_id);
      if (!parent) return complete ? at : null;
      at = parent;
    }
    return at;
  };
  const answers: Array<[Comment, Comment]> = [];
  byId.forEach((comment) => {
    const first = firstOf(comment);
    if (!first) return;
    if (first === comment) threads.set(comment.id, { comment, replies: [] });
    else answers.push([first, comment]);
  });
  for (const [first, comment] of answers) {
    const parent = comment.parent_id === first.id ? undefined : byId.get(comment.parent_id!);
    threads.get(first.id)?.replies.push({ comment, to: parent?.commenter?.username });
  }
  threads.forEach(({ replies }) => replies.sort((a, b) => new Date(a.comment.createdAt).getTime() - new Date(b.comment.createdAt).getTime()));
  return Array.from(threads.values());
}

/** The comments of a video, and what a person can do with them. The server decides who may. */
export function useComments(videoId: string, order: CommentOrder = 'latest') {
  const client = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: ['comments', videoId, order],
    queryFn: ({ pageParam }) => commentsApi.getVideoComments(videoId, pageParam, PAGE, order),
    initialPageParam: 1,
    getNextPageParam: ({ currentPage, totalPages }) => (currentPage < totalPages ? currentPage + 1 : undefined),
    enabled: Boolean(videoId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const { data, hasNextPage } = query;
  const threads = useMemo(() => threadsOf(data?.pages.flatMap((page) => page.comments ?? []) ?? [], !hasNextPage), [data, hasNextPage]);

  // Both orders change.
  const onSuccess = () => client.invalidateQueries({ queryKey: ['comments', videoId] });
  const add = useMutation({ mutationFn: ({ content, parentId }: { content: string; parentId?: number }) => commentsApi.addComment(Number(videoId), content, parentId), onSuccess });
  const edit = useMutation({ mutationFn: ({ id, content }: { id: number; content: string }) => commentsApi.editComment(id, content), onSuccess });
  const remove = useMutation({ mutationFn: (id: number) => commentsApi.deleteComment(id), onSuccess });
  const pin = useMutation({ mutationFn: async ({ id, pinned }: { id: number; pinned: boolean }) => { await (pinned ? commentsApi.pinComment(id) : commentsApi.unpinComment(id)); }, onSuccess });

  return { ...query, threads, total: data?.pages[0]?.totalComments ?? 0, add, edit, remove, pin };
}

export type Comments = ReturnType<typeof useComments>;
