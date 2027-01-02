// Wall-clock helpers. Workers run in UTC; people (and budgets) live in a zone.

// Offset (ms) such that wallClockAsUTC === instant + offset, for `tz` at `t`.
export function tzOffset(t, tz) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const m = {};
  for (const p of dtf.formatToParts(new Date(t))) m[p.type] = p.value;
  const asUTC = Date.UTC(+m.year, +m.month - 1, +m.day, +(m.hour % 24), +m.minute, +m.second);
  return asUTC - t;
}

// The UTC instant for wall-clock Y/M/D H:M in `tz` (DST-safe via one refine).
export function wallToInstant(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let inst = guess - tzOffset(guess, tz);
  inst = guess - tzOffset(inst, tz);
  return inst;
}

// Calendar day and month containing `now`, and when each ends.
export function periodsAt(now, tz) {
  const p = {};
  for (const x of new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now))) p[x.type] = x.value;
  return {
    day: `${p.year}-${p.month}-${p.day}`, month: `${p.year}-${p.month}`,
    dayEnds: wallToInstant(+p.year, +p.month, +p.day + 1, 0, 0, tz),
    monthEnds: wallToInstant(+p.year, +p.month + 1, 1, 0, 0, tz),
  };
}
