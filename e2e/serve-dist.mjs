import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const host = '127.0.0.1';
const port = 4320;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const indexFile = path.join(root, 'index.html');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
};

function isFile(filePath) {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function send(res, status, contentType, body) {
  res.writeHead(status, { 'Content-Type': contentType });
  res.end(body);
}

if (!isFile(indexFile)) {
  console.error('dist/index.html not found. Run npm run test:e2e, which builds the site first.');
  process.exit(1);
}

const server = createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', `http://${host}:${port}`).pathname);
  } catch {
    send(res, 400, 'text/plain; charset=utf-8', 'Bad Request');
    return;
  }

  const filePath = path.join(root, pathname);
  if (filePath !== root && !filePath.startsWith(root + path.sep)) {
    send(res, 404, 'text/plain; charset=utf-8', 'Not Found');
    return;
  }

  if (isFile(filePath)) {
    const contentType = contentTypes[path.extname(filePath)] ?? 'application/octet-stream';
    send(res, 200, contentType, readFileSync(filePath));
    return;
  }

  // Single-page app fallback: addresses without a file extension are answered with the app shell.
  if (path.extname(pathname) === '') {
    send(res, 200, contentTypes['.html'], readFileSync(indexFile));
    return;
  }

  send(res, 404, 'text/plain; charset=utf-8', 'Not Found');
});

server.on('error', error => {
  console.error(error);
  process.exit(1);
});

server.listen(port, host);
