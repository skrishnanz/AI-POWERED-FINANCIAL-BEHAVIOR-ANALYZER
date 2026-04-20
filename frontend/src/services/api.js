import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 15000, // 15s timeout — pages never hang forever
});

export default api;
