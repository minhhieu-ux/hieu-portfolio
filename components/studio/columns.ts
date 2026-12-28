// The Gallery is one list, dealt out to the three columns of a wide screen in
// turn (components/showreel.tsx: card i is in column i % 3). These change one
// column and leave the cards of the others where they are.
export const COLUMNS = 3;

const split = <T>(list: T[]) =>
  Array.from({ length: COLUMNS }, (_, c) =>
    list.filter((_, i) => i % COLUMNS === c),
  );
const join = <T>(cols: T[][], n: number) =>
  Array.from({ length: n }, (_, i) => cols[i % COLUMNS][(i / COLUMNS) | 0]);

/** In its own column a card moves to that place; from another column the two
 *  change places. */
export function place<T>(list: T[], from: number, to: number) {
  if (from === to || !(from in list) || !(to in list)) return list;
  if (from % COLUMNS !== to % COLUMNS) {
    const next = [...list];
    [next[from], next[to]] = [list[to], list[from]];
    return next;
  }
  const cols = split(list);
  const col = cols[from % COLUMNS];
  const [card] = col.splice((from / COLUMNS) | 0, 1);
  col.splice((to / COLUMNS) | 0, 0, card);
  return join(cols, list.length);
}

/** On top of the column whose turn it is. */
export function add<T>(list: T[], card: T) {
  const cols = split(list);
  cols[list.length % COLUMNS].unshift(card);
  return join(cols, list.length + 1);
}

/** Its column closes up; the longest column's last card evens them out. */
export function take<T>(list: T[], at: number) {
  const cols = split(list);
  cols[at % COLUMNS].splice((at / COLUMNS) | 0, 1);
  const long = (list.length - 1) % COLUMNS;
  if (long !== at % COLUMNS) cols[at % COLUMNS].push(cols[long].pop()!);
  return join(cols, list.length - 1);
}
