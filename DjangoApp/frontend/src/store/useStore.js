import { create } from 'zustand';
import * as api from '../api/client';
import { normalizeTask } from '../utils/taskType';

// Per-object request counters: when several PATCHes are in flight for one
// object, only the response of the latest one is applied.
const seq = {};
const nextSeq = (id) => (seq[id] = (seq[id] || 0) + 1);

// What the list shows and how it is sorted (kept in this browser).
const DEFAULT_VIEW = { sort: 'custom', recurring: true, hubs: true };
const loadView = () => {
  try { return { ...DEFAULT_VIEW, ...JSON.parse(localStorage.getItem('plider.view')) }; } catch { return DEFAULT_VIEW; }
};

export const useStore = create((set, get) => ({
  hubs: [],
  tasks: [],
  view: loadView(),
  openTaskId: null, // task whose card is open
  openHubId: null, // hub whose card is open
  drag: null, // { kind: 'task' | 'hub', id } while something is being dragged

  setDrag: (drag) => set({ drag }),
  openTask: (id) => set({ openTaskId: id }),
  closeTask: () => set({ openTaskId: null }),
  openHub: (id) => set({ openHubId: id }),
  closeHub: () => set({ openHubId: null }),

  setView: (patch) => {
    const view = { ...get().view, ...patch };
    try { localStorage.setItem('plider.view', JSON.stringify(view)); } catch { /* storage unavailable */ }
    set({ view });
  },

  fetchHubs: async () => {
    try {
      const { data } = await api.getHubs();
      set({ hubs: data });
    } catch (e) {
      console.error('Failed to fetch hubs', e);
    }
  },

  fetchTasks: async () => {
    try {
      const { data } = await api.getTasks();
      set({ tasks: data });
    } catch (e) {
      console.error('Failed to fetch tasks', e);
    }
  },

  addHub: async (hubData) => {
    const { data } = await api.createHub(hubData);
    set((s) => ({ hubs: [...s.hubs, data] }));
    return data;
  },

  addTask: async (taskData) => {
    const { data } = await api.createTask(taskData);
    set((s) => ({ tasks: [...s.tasks, data] }));
    return data;
  },

  // Optimistic: the UI updates immediately, the server response then replaces it.
  updateTask: async (id, patch) => {
    set((s) => ({
      tasks: s.tasks.map((t) => (t.task_id === id ? normalizeTask({ ...t, ...patch }) : t)),
    }));
    const n = nextSeq(id);
    try {
      const { data } = await api.updateTask(id, patch);
      if (seq[id] === n) {
        set((s) => ({ tasks: s.tasks.map((t) => (t.task_id === id ? data : t)) }));
      }
    } catch (e) {
      console.error('Failed to update task', e);
      if (seq[id] === n) await get().fetchTasks();
    }
  },

  updateHub: async (id, patch) => {
    set((s) => ({ hubs: s.hubs.map((h) => (h.hub_id === id ? { ...h, ...patch } : h)) }));
    const n = nextSeq(id);
    try {
      const { data } = await api.updateHub(id, patch);
      if (seq[id] === n) {
        set((s) => ({ hubs: s.hubs.map((h) => (h.hub_id === id ? data : h)) }));
      }
    } catch (e) {
      console.error('Failed to update hub', e);
      if (seq[id] === n) await get().fetchHubs();
    }
  },

  // Save a new custom order: { tasks: [{ id, position, hub? }], hubs: [{ id, position }] }.
  // The list updates immediately; one request writes every changed `position` to the database.
  reorder: async ({ tasks: tEntries = [], hubs: hEntries = [] }) => {
    if (!tEntries.length && !hEntries.length) return;
    const tMap = new Map(tEntries.map((e) => [e.id, e]));
    const hMap = new Map(hEntries.map((e) => [e.id, e]));
    set((s) => ({
      tasks: s.tasks.map((t) => {
        const e = tMap.get(t.task_id);
        return e ? { ...t, position: e.position, ...('hub' in e ? { hub: e.hub } : {}) } : t;
      }),
      hubs: s.hubs.map((h) => (hMap.has(h.hub_id) ? { ...h, position: hMap.get(h.hub_id).position } : h)),
    }));
    try {
      await api.reorder({ tasks: tEntries, hubs: hEntries });
    } catch (e) {
      console.error('Failed to save order', e);
      await Promise.all([get().fetchHubs(), get().fetchTasks()]);
    }
  },

  // The database cascades: deleting a hub deletes all of its tasks.
  deleteHub: async (id) => {
    set((s) => ({
      hubs: s.hubs.filter((h) => h.hub_id !== id),
      tasks: s.tasks.filter((t) => t.hub !== id),
      openHubId: s.openHubId === id ? null : s.openHubId,
    }));
    try {
      await api.deleteHub(id);
    } catch (e) {
      console.error('Failed to delete hub', e);
      await Promise.all([get().fetchHubs(), get().fetchTasks()]);
    }
  },

  deleteTask: async (id) => {
    set((s) => ({
      tasks: s.tasks.filter((t) => t.task_id !== id),
      openTaskId: s.openTaskId === id ? null : s.openTaskId,
    }));
    try {
      await api.deleteTask(id);
    } catch (e) {
      console.error('Failed to delete task', e);
      await get().fetchTasks();
    }
  },

  toggleTaskComplete: (id) => {
    const task = get().tasks.find((t) => t.task_id === id);
    if (task) get().updateTask(id, { is_completed: !task.is_completed });
  },
}));
