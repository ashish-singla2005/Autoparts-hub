import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the React app (5173) proxies API + uploaded images to Express (5000),
// so the browser sees a single origin and CORS is never an issue.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000', '/uploads': 'http://localhost:5000' } },
});
