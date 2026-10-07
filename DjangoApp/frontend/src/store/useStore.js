import { create } from 'zustand';
import { getHubs, getTasks, createTask, createHub, updateTask } from '../api/client';

export const useStore = create((set, get) => ({
  hubs: [],
  tasks: [],

  fetchHubs: async () => {
    try {
      const response = await getHubs();
      set({ hubs: response.data });
    } catch (error) {
      console.error("Error fetching hubs:", error);
    }
  },

  fetchTasks: async () => {
    try {
      const response = await getTasks();
      set({ tasks: response.data });
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  },

  addHub: async (hubData) => {
    try {
      await createHub(hubData);
      await get().fetchHubs();
    } catch (error) {
      console.error("Failed to create hub:", error.response?.data || error);
    }
  },

  addTask: async (taskData) => {
    try {
      await createTask(taskData);
      await get().fetchTasks();
    } catch (error) {
      console.error("Failed to create task:", error.response?.data || error);
    }
  },

  // THIS IS THE MISSING FUNCTION
  updateTask: async (taskId, taskData) => {
    try {
      await updateTask(taskId, taskData);
      await get().fetchTasks(); // Refresh UI after successful update
    } catch (error) {
      console.error("Failed to update task:", error.response?.data || error);
    }
  },

  toggleTaskComplete: async (taskId) => {
    const task = get().tasks.find(t => t.task_id === taskId);
    if (!task) return;

    try {
      await updateTask(taskId, { is_completed: !task.is_completed });
      await get().fetchTasks();
    } catch (error) {
      console.error("Failed to update task:", error);
    }
  },
}));