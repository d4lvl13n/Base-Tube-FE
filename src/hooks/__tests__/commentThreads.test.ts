import { threadsOf } from '../useComments';
import type { Comment } from '../../types/comment';

const comment = (id: number, parent: number | null, day: number, name = `person-${id}`) => ({
  id, parent_id: parent, content: `text ${id}`, createdAt: `2026-01-${String(day).padStart(2, '0')}T00:00:00Z`, commenter: { username: name },
}) as unknown as Comment;
const shape = (list: Comment[], complete = true) => threadsOf(list, complete).map((thread) => [thread.comment.id, thread.replies.map((reply) => reply.comment.id)]);

it('keeps the order of the comments, and puts the oldest answer first', () => {
  expect(shape([comment(9, null, 9), comment(5, 1, 5), comment(3, 1, 3), comment(1, null, 1)])).toEqual([[9, []], [1, [3, 5]]]);
});

it('puts an answer to an answer in the same thread, and says who it is for', () => {
  const [thread] = threadsOf([comment(3, 2, 3), comment(2, 1, 2, 'mia'), comment(1, null, 1)], true);
  expect(thread.replies.map(({ comment: { id }, to }) => [id, to])).toEqual([[2, undefined], [3, 'mia']]);
});

it('holds an answer back until its comment is read, and shows it alone when that one was deleted', () => {
  expect(shape([comment(8, 1, 8), comment(7, null, 7)], false)).toEqual([[7, []]]);
  expect(shape([comment(8, 1, 8), comment(7, null, 7)], true)).toEqual([[8, []], [7, []]]);
});

it('counts a comment once when two pages both hold it, and survives a loop', () => {
  expect(shape([comment(1, null, 1), comment(1, null, 1)])).toEqual([[1, []]]);
  expect(() => threadsOf([comment(1, 2, 1), comment(2, 1, 2)], true)).not.toThrow();
});
