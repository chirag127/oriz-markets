// Static preview server for out/ that mimics Cloudflare Workers static assets with
// assets.base_path "/markets", html_handling "auto-trailing-slash" and not_found_handling "404-page".
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.cwd(), process.argv[2] ?? 'out');
const port = Number(process.env.PORT ?? 4325);
const BASE_PATH = '/markets';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
};

function isFile(path: string): boolean {
  return existsSync(path) && statSync(path).isFile();
}

function send(res: import('node:http').ServerResponse, path: string, status = 200): void {
  res.writeHead(status, {
    'content-type': TYPES[extname(path)] ?? 'application/octet-stream',
  });
  createReadStream(path).pipe(res);
}

if (!existsSync(root)) {
  console.error(`Missing ${root}. Run pnpm build first.`);
  process.exit(1);
}

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/' || pathname === BASE_PATH) {
    res.writeHead(307, { location: `${BASE_PATH}/${url.search}` }).end();
    return;
  }

  if (!pathname.startsWith(`${BASE_PATH}/`)) {
    const nf = join(root, '404.html');
    if (isFile(nf)) send(res, nf, 404);
    else res.writeHead(404).end('Not found');
    return;
  }

  const rel = pathname.slice(BASE_PATH.length);
  const target = normalize(join(root, rel));
  if (!target.startsWith(root)) {
    res.writeHead(400).end('Bad path');
    return;
  }
  if (rel.endsWith('/') && isFile(join(target, 'index.html'))) {
    send(res, join(target, 'index.html'));
    return;
  }
  if (isFile(target)) {
    send(res, target);
    return;
  }
  if (!rel.endsWith('/') && isFile(join(target, 'index.html'))) {
    res.writeHead(307, { location: `${pathname}/${url.search}` }).end();
    return;
  }
  if (isFile(`${target}.html`)) {
    send(res, `${target}.html`);
    return;
  }
  send(res, join(root, '404.html'), 404);
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}${BASE_PATH}/`);
});
