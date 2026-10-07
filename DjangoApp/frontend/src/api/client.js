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

// Tasks
export const getTasks = () => api.get('tasks/');
export const createTask = (data) => api.post('tasks/', data);
export const updateTask = (id, data) => api.patch(`tasks/${id}/`, data);
export const deleteTask = (id) => api.delete(`tasks/${id}/`);

export default api;