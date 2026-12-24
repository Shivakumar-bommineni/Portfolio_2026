import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Dev server talks to the LIVE backend by default. Override with VITE_API_URL in frontend/.env
// (e.g. VITE_API_URL=http://localhost:5000 to use a local backend instead).
const LIVE_BACKEND = 'https://portfolio-2026-arz2.onrender.com';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = (env.VITE_API_URL || LIVE_BACKEND).replace(/\/+$/, '');
  return {
    plugins: [react()],
    // '@/services/api' means src/services/api, from any folder (jsconfig.json tells the editor the same)
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5174,
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          secure: target.startsWith('https'),
          // Cookies from the live API are host-only + Secure; make them usable on http://localhost
          cookieDomainRewrite: '',
          // The live API only accepts http://localhost:5173 / 5174, so any other local port would have every
          // POST/PUT refused. Only our own localhost pages are mapped; other origins are passed on as they are.
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq, req) => {
              if (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(req.headers.origin || '')) {
                proxyReq.setHeader('origin', 'http://localhost:5174');
              }
            });
          },
        },
      },
    },
  };
});
