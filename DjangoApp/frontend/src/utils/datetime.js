const pad = (n) => String(n).padStart(2, '0');

const NAMES = {
  ru: {
    weekdays: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
    months: ['янв', 'февр', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сент', 'окт', 'нояб', 'дек'],
  },
  en: {
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  },
};

export const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const toTimeStr = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const isoToParts = (iso) => {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  return { date: toDateStr(d), time: toTimeStr(d) };
};

export const partsToDate = (date, time) => new Date(`${date}T${time || '00:00'}`);

// "2026-10-04" -> "Вс, 4 окт" / "Sun, Oct 4"
export const fmtDate = (dateStr, lang = 'ru') => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const n = NAMES[lang];
  return lang === 'ru'
    ? `${n.weekdays[dt.getDay()]}, ${d} ${n.months[m - 1]}`
    : `${n.weekdays[dt.getDay()]}, ${n.months[m - 1]} ${d}`;
};

// "09:00" -> "9.00" (ru) / "9:00" (en)
export const fmtTime = (t, lang = 'ru') => {
  const [h, m] = t.split(':');
  return `${Number(h)}${lang === 'ru' ? '.' : ':'}${m}`;
};

// ISO -> "9 окт" / "Oct 9"
export const fmtShort = (iso, lang = 'ru') => {
  const d = new Date(iso);
  const n = NAMES[lang];
  return lang === 'ru' ? `${d.getDate()} ${n.months[d.getMonth()]}` : `${n.months[d.getMonth()]} ${d.getDate()}`;
};

// ISO -> "12:00 08.10" (planned time shown on list cards)
export const fmtPlanned = (iso) => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
};

// Deadline is "urgent" (drawn red) when it is 3 days away or less, or already passed.
export const isDeadlineUrgent = (iso, now = new Date()) =>
  new Date(iso).getTime() - now.getTime() <= 3 * 24 * 60 * 60 * 1000;
