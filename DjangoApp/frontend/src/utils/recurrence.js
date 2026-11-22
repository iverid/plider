const DAY = 24 * 60 * 60 * 1000;

// date + n units (D/W/M/Y). Months/years clamp to the last day of the month.
export const addUnits = (date, n, unit) => {
  const d = new Date(date);
  if (unit === 'D') d.setDate(d.getDate() + n);
  else if (unit === 'W') d.setDate(d.getDate() + 7 * n);
  else {
    const day = d.getDate();
    d.setDate(1);
    if (unit === 'M') d.setMonth(d.getMonth() + n);
    else d.setFullYear(d.getFullYear() + n);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
  }
  return d;
};

// Every `num` `unit`s, starting at `anchor`: all occurrences that touch [rangeStart, rangeEnd).
export const occurrences = (anchor, num, unit, durationMs, rangeStart, rangeEnd) => {
  const out = [];
  if (!num || num < 1) return out;
  let k = 0;
  const step = unit === 'D' ? num * DAY : unit === 'W' ? num * 7 * DAY : 0;
  if (step) k = Math.max(0, Math.floor((rangeStart - anchor) / step) - 1); // skip far past
  for (let guard = 0; guard < 4000; guard += 1, k += 1) {
    const d = addUnits(anchor, num * k, unit);
    if (d >= rangeEnd) break;
    if (d.getTime() + durationMs > rangeStart) out.push({ k, start: d });
  }
  return out;
};
