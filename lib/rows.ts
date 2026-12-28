/** The case study's pictures as rows: one across, or two `half` ones in a row
 *  side by side (a half without a neighbour takes the row for itself). Each
 *  comes with its place in the list. */
export function rowsOf<T extends object>(list: T[]): { pic: T; k: number }[][] {
  const half = (p?: T) => !!p && "half" in p && !!p.half;
  const rows: { pic: T; k: number }[][] = [];
  for (let k = 0; k < list.length; k++) {
    const row = [{ pic: list[k], k }];
    if (half(list[k]) && half(list[k + 1])) row.push({ pic: list[++k], k });
    rows.push(row);
  }
  return rows;
}
