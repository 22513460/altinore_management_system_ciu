import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'url';
import { defineConfig, loadEnv } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const gitValue = (args: string[]) => { try { return execFileSync('git', args, { encoding: 'utf8' }).trim(); } catch { return 'unknown'; } };
  const pkg = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as { version: string };
  const appVersion = pkg.version;
  const appBranch = process.env.VITE_APP_BRANCH || gitValue(['branch', '--show-current']);
  const appCommit = process.env.VITE_APP_COMMIT || gitValue(['rev-parse', '--short=8', 'HEAD']);
  const buildTime = new Date().toISOString();

  return {
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
      __APP_BRANCH__: JSON.stringify(appBranch),
      __APP_COMMIT__: JSON.stringify(appCommit),
      __APP_BUILD_TIME__: JSON.stringify(buildTime),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Vite dev middleware for /__env.js to match production server behavior
      {
        name: 'serve-env-js',
        configureServer(server) {
          server.middlewares.use('/__env.js', (req, res) => {
            res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
            res.setHeader('Cache-Control', 'no-store');
            const clientEnv = {
              VITE_SUPABASE_URL: env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL || '',
              VITE_SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '',
            };
            res.end(`window.__ENV__ = ${JSON.stringify(clientEnv)};`);
          });
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['altinore-circular-logo.png'],
        manifest: {
          id: '/',
          name: 'ALTİNÖRE - Restaurant Manager',
          short_name: 'ALTİNÖRE',
          description: 'ALTİNÖRE Luxury Turkish Restaurant POS and Order Management System',
          theme_color: '#FAF7F2',
          background_color: '#FAF7F2',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/altinore-circular-logo.png',
              sizes: 'any',
              type: 'image/png',
              purpose: 'any',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [
            /^\/rest\/v1/,
            /^\/auth\/v1/,
            /.*supabase\.co.*/,
            /^\/__env\.js/,
            /^\/healthz/,
            /^\/health/,
          ],
          runtimeCaching: [
            {
              // Supabase live API requests: STRICTLY NetworkOnly to prevent stale order data
              urlPattern: ({ url }) =>
                url.hostname.includes('supabase.co') ||
                url.pathname.includes('/rest/v1') ||
                url.pathname.includes('/auth/v1'),
              handler: 'NetworkOnly',
              options: {
                backgroundSync: undefined,
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
