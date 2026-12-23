/** Fourteen pictures fill five whole lines of four: a large one on the left, a line of small ones, a large one on the right. */
export const CYCLE = 14;

/** Where the large picture stands among the five of its group, and where the group starts. */
const GROUPS = [{ from: 0, place: 0 }, { from: 9, place: 2 }] as const;
const GROUP = 5;

export interface Place<T> {
  item: T;
  large: boolean;
}

/**
 * Gives each item its place on the wall. The order is kept, except inside a group: a large place
 * goes to the first of the five that has a picture. A group that is not whole has no large one, so
 * the wall never has a hole.
 */
export function wallOf<T>(items: readonly T[], hasPicture: (item: T) => boolean): Place<T>[] {
  const wall: Place<T>[] = items.map((item) => ({ item, large: false }));
  for (let start = 0; start < items.length; start += CYCLE) {
    for (const { from, place } of GROUPS) {
      const at = start + from;
      const group = items.slice(at, at + GROUP);
      if (group.length < GROUP) break;
      const found = group.findIndex(hasPicture);
      const [chosen] = group.splice(found < 0 ? place : found, 1);
      group.splice(place, 0, chosen);
      group.forEach((item, index) => { wall[at + index] = { item, large: index === place }; });
    }
  }
  return wall;
}
