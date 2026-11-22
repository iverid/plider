import { create } from 'zustand';
import { fmtDate, fmtTime, fmtShort } from '../utils/datetime';

const dict = {
  ru: {
    addHub: '+ Хаб', addTask: '+ Задача', defaultTask: 'Задача', defaultHub: 'Хаб',
    createTask: 'Создать задачу', createHub: 'Создать хаб',
    name: 'Название', cancel: 'Отмена', create: 'Создать',
    showProgress: 'Показ прогресса', deadline: 'Дедлайн', time: 'Время', color: 'Цвет',
    task: 'Задача', hub: 'Хаб', start: 'Начало', end: 'Конец', every: 'Раз в',
    noHub: 'Без хаба', notes: 'Заметки', delete: 'Удалить',
    notesPlaceholder: 'Пишите заметку: # заголовок, - список, [ ] чекбокс, **жирный**',
    livePreview: 'Предпросмотр',
    confirmDeleteTask: 'Удалить задачу?',
    confirmDeleteHub: 'Удалить хаб и все его задачи ({n})?',
    dropHere: 'Перетащите задачу сюда',
    progress: 'Прогресс', language: 'Язык',
    sort: 'Сортировка', sortCustom: 'Своя сортировка', sortUrgency: 'По срочности',
    sortHubsFirst: 'Хабы вперёд', sortTasksFirst: 'Задания вперёд',
    recInclude: 'Включать регулярные', recExclude: 'Исключать регулярные',
    hubsInclude: 'Включать хабы', hubsExclude: 'Исключать хабы',
  },
  en: {
    addHub: '+ Hub', addTask: '+ Task', defaultTask: 'Task', defaultHub: 'Hub',
    createTask: 'Create task', createHub: 'Create hub',
    name: 'Name', cancel: 'Cancel', create: 'Create',
    showProgress: 'Show progress', deadline: 'Deadline', time: 'Time', color: 'Color',
    task: 'Task', hub: 'Hub', start: 'Start', end: 'End', every: 'Every',
    noHub: 'No hub', notes: 'Notes', delete: 'Delete',
    notesPlaceholder: 'Write a note: # heading, - list, [ ] checkbox, **bold**',
    livePreview: 'Preview',
    confirmDeleteTask: 'Delete this task?',
    confirmDeleteHub: 'Delete this hub and all its tasks ({n})?',
    dropHere: 'Drag a task here',
    progress: 'Progress', language: 'Language',
    sort: 'Sort', sortCustom: 'Custom order', sortUrgency: 'By urgency',
    sortHubsFirst: 'Hubs first', sortTasksFirst: 'Tasks first',
    recInclude: 'Show recurring', recExclude: 'Hide recurring',
    hubsInclude: 'Show hubs', hubsExclude: 'Hide hubs',
  },
};

const UNITS = {
  ru: { D: ['день', 'дня', 'дней'], W: ['неделю', 'недели', 'недель'], M: ['месяц', 'месяца', 'месяцев'], Y: ['год', 'года', 'лет'] },
  en: { D: ['day', 'days'], W: ['week', 'weeks'], M: ['month', 'months'], Y: ['year', 'years'] },
};

const ruForm = (n) => {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return 2;
  if (b === 1) return 0;
  if (b >= 2 && b <= 4) return 1;
  return 2;
};

export const unitLabel = (lang, n, unit) =>
  lang === 'ru' ? UNITS.ru[unit][ruForm(n)] : UNITS.en[unit][n === 1 ? 0 : 1];

const stored = () => {
  try { return localStorage.getItem('plider.lang'); } catch { return null; }
};

export const useLang = create((set) => ({
  lang: stored() === 'en' ? 'en' : 'ru',
  setLang: (lang) => {
    try { localStorage.setItem('plider.lang', lang); } catch { /* storage unavailable */ }
    set({ lang });
  },
}));

// Everything a component needs to render text/dates in the chosen language.
export const useI18n = () => {
  const lang = useLang((s) => s.lang);
  const t = (key, vars = {}) =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, v), dict[lang][key] ?? key);
  return {
    lang,
    t,
    fmtDate: (d) => fmtDate(d, lang),
    fmtTime: (x) => fmtTime(x, lang),
    fmtShort: (iso) => fmtShort(iso, lang),
    unitLabel: (n, unit) => unitLabel(lang, n, unit),
  };
};
