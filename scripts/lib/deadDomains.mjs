// Dead-domain pruning for the daily security lists (zero-day plan, phase 3):
// a listed host whose name hasn't existed in DNS for 14 days in a row leaves
// the published list. Upstream still lists it, so if it comes back it is
// seen alive at the next check and listed again. Only NXDOMAIN counts as
// dead; a timeout or server failure leaves a host's state as it was.
import { Resolver } from "node:dns/promises";

export const DEAD_DAYS = 14;
const DAY = 86_400_000;

/** Today's answers -> the next state. deadSince: host -> first day seen dead (YYYY-MM-DD). */
export function nextDeadState(deadSince, answers, today) {
  const next = {};
  for (const [host, answer] of answers) {
    if (answer === "dead") next[host] = deadSince[host] ?? today;
    else if (answer === "unknown" && deadSince[host]) next[host] = deadSince[host];
  }
  return next;
}

/** The hosts to publish: all but those dead for DEAD_DAYS or more. */
export function dropDead(hosts, deadSince, today) {
  const cutoff = Date.parse(today) - DEAD_DAYS * DAY;
  return hosts.filter((host) => !deadSince[host] || Date.parse(deadSince[host]) > cutoff);
}

/** A run whose answers look like a broken resolver, not a list: nothing is learned from it. */
export function answersTrustworthy(answers) {
  let dead = 0;
  let unknown = 0;
  for (const answer of answers.values()) {
    if (answer === "dead") dead++;
    else if (answer === "unknown") unknown++;
  }
  const total = answers.size || 1;
  return dead / total < 0.8 && unknown / total < 0.3;
}

/** "alive" | "dead" | "unknown" for each host, through public resolvers. */
export async function checkHosts(hosts, { concurrency = 200, servers = ["1.1.1.1", "8.8.8.8", "9.9.9.9"] } = {}) {
  const resolver = new Resolver({ timeout: 4000, tries: 2 });
  resolver.setServers(servers);
  const answers = new Map();
  let next = 0;
  const work = async () => {
    while (next < hosts.length) {
      const host = hosts[next++];
      try {
        await resolver.resolve4(host);
        answers.set(host, "alive");
      } catch (error) {
        // ENODATA: the name exists with no A record (mail-only, IPv6-only): alive.
        const code = error?.code;
        answers.set(host, code === "ENOTFOUND" ? "dead" : code === "ENODATA" ? "alive" : "unknown");
      }
    }
  };
  await Promise.all(Array.from({ length: concurrency }, work));
  return answers;
}
