/** One large picture, then two lines of two: the large one comes back every five. */
export const GROUP = 5;

export interface Line<T> {
  key: string;
  items: T[];
}

/**
 * Lays the pictures of a wall in lines that are always whole. The order is kept, except that the
 * place alone on its line goes to the first of its five that has a picture. A wide screen has lines
 * of two and of three.
 */
export function linesOf<T extends { id: number | string }>(items: readonly T[], hasPicture: (item: T) => boolean, wide: boolean): Line<T>[] {
  const lines: Line<T>[] = [];
  const add = (of: T[]) => { if (of.length) lines.push({ key: of.map(({ id }) => id).join('-'), items: of }); };
  for (let start = 0; start < items.length; start += GROUP) {
    const group = items.slice(start, start + GROUP);
    if (wide) {
      if (group.length === 4) { add(group.slice(0, 2)); add(group.slice(2)); }
      else if (group.length === GROUP) { add(group.slice(0, 2)); add(group.slice(2)); }
      else add(group);
      continue;
    }
    if (group.length % 2) {
      const found = Math.max(0, group.findIndex(hasPicture));
      add(group.splice(found, 1));
    }
    for (let at = 0; at < group.length; at += 2) add(group.slice(at, at + 2));
  }
  return lines;
}
