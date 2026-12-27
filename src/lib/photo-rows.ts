/**
 * Arranges photographs of any shape in rows, in their given order and without
 * cropping. Within a row all have the same height, so a row's height depends on
 * the sum of its shapes (width ÷ height): a small sum makes a tall row.
 *
 * `rhythm` gives the sum each row should come near, in turn. This is what makes
 * large and small rows alternate. The same photographs always give the same
 * rows, so nothing moves between visits.
 */
export function photoRows(ratios: number[], rhythm: number[], mostPerRow = 4): number[][] {
  type Plan = { cost: number; rows: number[][] };
  const known = new Map<string, Plan>();
  const plan = (from: number, row: number): Plan => {
    if (from === ratios.length) return { cost: 0, rows: [] };
    const key = `${from}:${row % rhythm.length}`;
    const before = known.get(key);
    if (before) return before;
    const target = rhythm[row % rhythm.length];
    let best: Plan = { cost: Infinity, rows: [] };
    let sum = 0;
    for (let to = from + 1; to <= Math.min(ratios.length, from + mostPerRow); to++) {
      sum += ratios[to - 1];
      const rest = plan(to, row + 1);
      const cost = ((sum - target) / target) ** 2 + rest.cost;
      if (cost < best.cost) best = { cost, rows: [Array.from({ length: to - from }, (_, i) => from + i), ...rest.rows] };
    }
    known.set(key, best);
    return best;
  };
  return plan(0, 0).rows;
}

export const sumOf = (row: number[], ratios: number[]) => row.reduce((sum, i) => sum + ratios[i], 0);
