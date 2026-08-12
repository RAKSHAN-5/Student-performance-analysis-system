// Dynamic API Base determination depending on whether running in Vite dev server (port 5173) or served by backend
export const API_BASE = window.location.port === '5173' 
  ? 'http://localhost:5000/api' 
  : '/api';
