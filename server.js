import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8766;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let fullPath;

  if (urlPath === '/vendor/three.module.js') {
    fullPath = path.join(ROOT, 'node_modules', 'three', 'build', 'three.module.js');
  } else if (urlPath === '/vendor/three.core.js') {
    fullPath = path.join(ROOT, 'node_modules', 'three', 'build', 'three.core.js');
  } else {
    const rel = urlPath === '/' ? '/index.html' : urlPath;
    fullPath = path.normalize(path.join(ROOT, rel));
  }

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Subway Runner server listening at http://127.0.0.1:${PORT}`);
});
