import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Dev server talks to the LIVE backend by default. Override with VITE_API_URL in frontend/.env
// (e.g. VITE_API_URL=http://localhost:5000 to use a local backend instead).
const LIVE_BACKEND = 'https://portfolio-2026-arz2.onrender.com';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = (env.VITE_API_URL || LIVE_BACKEND).replace(/\/+$/, '');
  return {
    plugins: [react()],
    server: {
      port: 5174,
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          secure: target.startsWith('https'),
          // Cookies from the live API are host-only + Secure; make them usable on http://localhost
          cookieDomainRewrite: '',
        },
      },
    },
  };
});
