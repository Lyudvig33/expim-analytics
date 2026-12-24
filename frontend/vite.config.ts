import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The API runs on :3000; the dev server proxies /v1 so the app needs no CORS or env.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/v1': process.env.VITE_BACKEND_HOST ?? 'http://localhost:3000' },
  },
});
