// Finds the few items whose removal fixes something (delta debugging, simplified):
// fixes(subset) says whether turning off that subset of Moat's actions fixes the page.
// Returns the smallest set it finds, or [] when turning off everything doesn't fix it.
export async function findCulprits(items, fixes) {
  if (items.length === 0 || !(await fixes(items))) return [];
  return narrow(items, [], fixes);
}

/** Culprits within `items`, given `alsoOff` stays off the whole time. */
async function narrow(items, alsoOff, fixes) {
  if (items.length === 1) return items;
  const half = Math.ceil(items.length / 2);
  const a = items.slice(0, half);
  const b = items.slice(half);
  if (await fixes([...a, ...alsoOff])) return narrow(a, alsoOff, fixes);
  if (await fixes([...b, ...alsoOff])) return narrow(b, alsoOff, fixes);
  // Needs something from each half.
  return [...(await narrow(a, [...b, ...alsoOff], fixes)), ...(await narrow(b, [...a, ...alsoOff], fixes))];
}
