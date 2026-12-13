// Optional local preview; static hosting only needs index.html and public/.
import http from 'node:http';
import { readFileSync } from 'node:fs';
const files = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/public/style.css': ['public/style.css', 'text/css'],
  '/public/app.js': ['public/app.js', 'text/javascript'],
};
http.createServer((req, res) => {
  const file = files[new URL(req.url, 'http://localhost').pathname];
  if (req.method !== 'GET' || !file) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': `${file[1]}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(readFileSync(new URL(file[0], import.meta.url)));
}).listen(Number(process.env.PORT || 3000), '0.0.0.0', () => console.log('DROPP Clothings: http://localhost:3000'));
