// Decides whether Moat stays inside its performance budget next to uBO Lite
// (scripts/benchmark/perf-budget.mjs). Each arm has one run per round; the
// median of each metric is compared, so one noisy round can't pass or fail it.
// Budgets live in scripts/benchmark/perf-budget.json.

export function median(values) {
  const s = [...values].sort((a, b) => a - b);
  if (s.length === 0) return NaN;
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** @param {{ cpuS: number, memMB: number, workerAsleepPct: number }[]} runs */
export function summarizeRuns(runs) {
  return {
    cpuS: median(runs.map((r) => r.cpuS)),
    memMB: median(runs.map((r) => r.memMB)),
    workerAsleepPct: median(runs.map((r) => r.workerAsleepPct)),
  };
}

/** Returns one line per broken budget; empty when Moat is inside all of them. */
export function perfVerdict(moatRuns, refRuns, budget) {
  const moat = summarizeRuns(moatRuns);
  const ref = summarizeRuns(refRuns);
  const over = (a, b) => Math.round((a / b - 1) * 100);
  const reasons = [];
  if (moat.memMB > ref.memMB * (1 + budget.memPct / 100))
    reasons.push(`memory ${Math.round(moat.memMB)} MB is ${over(moat.memMB, ref.memMB)}% over ${Math.round(ref.memMB)} MB (budget ${budget.memPct}%)`);
  if (moat.cpuS > ref.cpuS * (1 + budget.cpuPct / 100))
    reasons.push(`CPU ${moat.cpuS.toFixed(1)} s is ${over(moat.cpuS, ref.cpuS)}% over ${ref.cpuS.toFixed(1)} s (budget ${budget.cpuPct}%)`);
  // Relative, not absolute: uBO Lite's worker is itself awake ~65% of a busy run.
  if (moat.workerAsleepPct < ref.workerAsleepPct - budget.workerAsleepGapPts)
    reasons.push(`worker asleep ${Math.round(moat.workerAsleepPct)}% of the time vs ${Math.round(ref.workerAsleepPct)}% (budget ${budget.workerAsleepGapPts} points less)`);
  return reasons;
}

/** Soak: memory growth from the first sample at or after warmupMin to the last.
 * @param {{ min: number, memMB: number }[]} samples */
export function soakVerdict(samples, budget) {
  const start = samples.find((s) => s.min >= budget.soakWarmupMin);
  const end = samples.at(-1);
  if (!start || !end || end === start) return ["soak too short to judge"];
  const growthPct = (end.memMB / start.memMB - 1) * 100;
  return growthPct > budget.soakGrowthPct
    ? [`memory grew ${Math.round(growthPct)}% (${Math.round(start.memMB)} -> ${Math.round(end.memMB)} MB) after warm-up (budget ${budget.soakGrowthPct}%)`]
    : [];
}
