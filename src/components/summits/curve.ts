/*
 * The curve of the ESCDU mark, as a graph of the Summits: time runs along it,
 * and every edition is a point on it. The opening of /summits shows it as it
 * is, and the archive below turned by a quarter, so that time runs down the
 * page. Positions are percentages. It has no other scale, and says nothing
 * about years that have no point.
 */

type Point = [number, number];
type Curve = [Point, Point, Point, Point];

const CURVE: Curve = [
  [0, 100],
  [50, 100],
  [80, 84],
  [100, 4],
];
/** Between these lie the editions. What is left at the end belongs to those to come. */
const FIRST = 5;
const LAST = 90;
const ALONE = 62;
/** Years without an edition count, but a long pause must not push the others together. */
const LONGEST_GAP = 4;

const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const round = (n: number) => Math.round(n * 100) / 100;

/** Both parts of the curve, cut at `t` (de Casteljau). */
function cut([a, b, c, d]: Curve, t: number): [Curve, Curve] {
  const [ab, bc, cd] = [mix(a, b, t), mix(b, c, t), mix(c, d, t)];
  const [abc, bcd] = [mix(ab, bc, t), mix(bc, cd, t)];
  const middle = mix(abc, bcd, t);
  return [
    [a, ab, abc, middle],
    [middle, bcd, cd, d],
  ];
}

function cutAt(x: number) {
  let [low, high] = [0, 1];
  for (let i = 0; i < 24; i++) {
    const t = (low + high) / 2;
    if (cut(CURVE, t)[0][3][0] < x) low = t;
    else high = t;
  }
  return cut(CURVE, low);
}

const path = (curve: Curve) => {
  const [a, b, c, d] = curve.map((point) => point.map(round).join(" "));
  return `M${a} C${b}, ${c}, ${d}`;
};

/** Where the editions stand on the curve, for years in rising order. `y` counts from the top. */
export function plot(years: number[]): { x: number; y: number }[] {
  const steps = years.map((year, i) => (i ? Math.min(year - years[i - 1], LONGEST_GAP) : 0));
  const all = steps.reduce((sum, step) => sum + step, 0);
  let passed = 0;
  return steps.map((step) => {
    passed += step;
    const x = all ? FIRST + ((LAST - FIRST) * passed) / all : ALONE;
    return { x: round(x), y: round(cutAt(x)[0][3][1]) };
  });
}

/** The curve up to a point, and what follows it. */
export function curveAround(x: number) {
  const [before, after] = cutAt(x);
  return { after: path(after), before: path(before) };
}
