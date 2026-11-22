// Mirror of the server rules (TaskSerializer + Task.save()), used for instant (optimistic)
// UI updates. The server stays the source of truth: its response replaces this guess.
//   recurrence set -> REC (keeps every field); both times set -> SCH; otherwise NOR.
//   NOR / SCH have no recurrence: reccur_num and reccur_unit are NULL.
export const normalizeTask = (task) => {
  const t = { ...task };
  if (t.reccur_num > 0) {
    t.reccur_unit = t.reccur_unit || 'W';
    t.type = 'REC';
  } else if (t.start_time && t.end_time) {
    t.type = 'SCH';
    t.reccur_num = null;
    t.reccur_unit = null;
  } else {
    t.type = 'NOR';
    t.start_time = null;
    t.end_time = null;
    t.reccur_num = null;
    t.reccur_unit = null;
  }
  return t;
};
