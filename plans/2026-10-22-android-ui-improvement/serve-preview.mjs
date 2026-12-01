// Local-only QA of the exact static bundle, without a production backend.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.env.QA_STATIC_ROOT || 'android/app/src/main/assets/public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.pdf': 'application/pdf', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg' };
http.createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
  if (url.pathname.startsWith('/api/')) { response.writeHead(503, { 'content-type': 'application/json' }).end('{"error":"QA backend unavailable"}'); return; }
  let file;
  try { file = path.resolve(root, '.' + decodeURIComponent(url.pathname)); }
  catch { response.writeHead(400).end(); return; }
  if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(root, 'index.html');
  response.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  if (request.method === 'HEAD') response.end(); else fs.createReadStream(file).pipe(response);
}).listen(4174, '127.0.0.1', () => console.log('Static mobile QA: http://127.0.0.1:4174'));
