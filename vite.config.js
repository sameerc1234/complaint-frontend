import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const target = env.VITE_API_BASE_URL || 'http://localhost:8080';

  return defineConfig({
    plugins: [react()],
    server: {
      proxy: {
        // proxy only API calls; leave frontend assets served by Vite
        '/login': { target, changeOrigin: true },
        '/complaint': { target, changeOrigin: true },
        '/complaints': { target, changeOrigin: true },
        '/admin': { target, changeOrigin: true },
        '/dashboard': { target, changeOrigin: true },
        '/staff': { target, changeOrigin: true },
        '/uploads': { target, changeOrigin: true },
      },
    },
  });
};
