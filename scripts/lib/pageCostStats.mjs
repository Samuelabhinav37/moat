// Summaries for the page-cost benchmark: median, 75th percentile, and the
// difference between two setups with a bootstrap 90% interval, so a gap is
// only called real when the interval clears zero.

export function quantile(values, q) {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return NaN;
  const i = (v.length - 1) * q;
  const lo = Math.floor(i);
  return v[lo] + (v[Math.ceil(i)] - v[lo]) * (i - lo);
}

export const median = (values) => quantile(values, 0.5);

/** Median of B minus median of A, with a bootstrap interval (deterministic seed). */
export function diffInterval(a, b, { rounds = 2000, level = 0.9, seed = 7 } = {}) {
  let s = seed >>> 0;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const pick = (v) => Array.from(v, () => v[Math.floor(rand() * v.length)]);
  const diffs = [];
  for (let i = 0; i < rounds; i++) diffs.push(median(pick(b)) - median(pick(a)));
  const tail = (1 - level) / 2;
  return { diff: median(b) - median(a), low: quantile(diffs, tail), high: quantile(diffs, 1 - tail) };
}
