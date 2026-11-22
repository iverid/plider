import axios from 'axios';

const api = axios.create({
  baseURL: 'http://127.0.0.1:8000/api/',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Hubs
export const getHubs = () => api.get('hubs/');
export const createHub = (data) => api.post('hubs/', data);
export const updateHub = (id, data) => api.patch(`hubs/${id}/`, data);
export const deleteHub = (id) => api.delete(`hubs/${id}/`);

// Tasks
export const getTasks = () => api.get('tasks/');
export const createTask = (data) => api.post('tasks/', data);
export const updateTask = (id, data) => api.patch(`tasks/${id}/`, data);
export const deleteTask = (id) => api.delete(`tasks/${id}/`);

// Custom order: several position changes saved together
export const reorder = (data) => api.post('reorder/', data);

export default api;
