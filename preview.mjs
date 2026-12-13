// Local preview for the static pages and the same API handlers used by Vercel.
import http from 'node:http';
import { readFileSync } from 'node:fs';
const files = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/admin.html': ['admin.html', 'text/html'],
  '/public/style.css': ['public/style.css', 'text/css'],
  '/public/app.js': ['public/app.js', 'text/javascript'],
  '/public/admin.js': ['public/admin.js', 'text/javascript'],
};
const handlers = {
  '/api/create-link': (await import('./api/create-link.mjs')).default,
  '/api/reward': (await import('./api/reward.mjs')).default,
  '/api/spin': (await import('./api/spin.mjs')).default,
};
http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (handlers[pathname]) { await handlers[pathname](req, res); return; }
  const file = files[pathname];
  if (req.method !== 'GET' || !file) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': `${file[1]}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(readFileSync(new URL(file[0], import.meta.url)));
}).listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('DROPP Clothings: http://localhost:3000'));
