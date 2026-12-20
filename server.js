/**
 * Production Web Server for ALTİNÖRE Restaurant Manager
 * Compatible with Google Cloud Run (respects PORT, 0.0.0.0 host, health checks, PWA headers, and SPA routing).
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.join(__dirname, 'dist');

const app = express();
const PORT = process.env.PORT || 8080;
const HOST = '0.0.0.0';

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Health check endpoints for Google Cloud Run (Startup & Liveness probes)
app.get('/healthz', (req, res) => {
  res.status(200).send('OK');
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Runtime configuration endpoint:
// Safely provides ONLY public frontend client variables (VITE_SUPABASE_*) to the browser.
// Private credentials (GEMINI_API_KEY, database passwords, service role keys) are NEVER exposed.
app.get('/__env.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const publicEnv = {
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL || '',
    VITE_SUPABASE_ANON_KEY: process.env.VITE_SUPABASE_ANON_KEY || '',
  };

  res.send(`window.__ENV__ = ${JSON.stringify(publicEnv)};`);
});

// Service Worker must NEVER be cached by browser HTTP cache to ensure immediate PWA updates
app.get('/sw.js', (req, res, next) => {
  const swPath = path.join(DIST_DIR, 'sw.js');
  if (fs.existsSync(swPath)) {
    res.setHeader('Content-Type', 'application/javascript; charset=UTF-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    return res.sendFile(swPath);
  }
  next();
});

// Web App Manifest
app.get('/manifest.webmanifest', (req, res, next) => {
  const manifestPath = path.join(DIST_DIR, 'manifest.webmanifest');
  if (fs.existsSync(manifestPath)) {
    res.setHeader('Content-Type', 'application/manifest+json; charset=UTF-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.sendFile(manifestPath);
  }
  next();
});

// Static assets with immutable caching for hashed files
app.use(
  '/assets',
  express.static(path.join(DIST_DIR, 'assets'), {
    maxAge: '1y',
    immutable: true,
  })
);

// General static files from dist
app.use(
  express.static(DIST_DIR, {
    maxAge: '1h',
    setHeaders: (res, filePath) => {
      // Do not cache html files
      if (filePath.endsWith('.html')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  })
);

// SPA Routing Fallback: Return index.html for all non-file routes
app.get('*', (req, res) => {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(indexPath);
  } else {
    res.status(503).send('Application build not found. Run "pnpm run build" first.');
  }
});

// Start listening
const server = app.listen(PORT, HOST, () => {
  console.log(`[ALTİNÖRE] Production server running on http://${HOST}:${PORT}`);
  console.log(`[ALTİNÖRE] Health check active at http://${HOST}:${PORT}/healthz`);
});

// Graceful shutdown on SIGTERM / SIGINT (sent by Cloud Run during scaling/redeploy)
function shutdown(signal) {
  console.log(`[ALTİNÖRE] Received ${signal}. Gracefully shutting down...`);
  server.close(() => {
    console.log('[ALTİNÖRE] HTTP server closed. Process exiting.');
    process.exit(0);
  });
  // Force shutdown if connections do not close in 10s
  setTimeout(() => {
    console.error('[ALTİNÖRE] Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
