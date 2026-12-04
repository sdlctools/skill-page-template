#!/usr/bin/env node
// Serves this folder at http://localhost:8000 (or the port given), to preview the page as it will be published.
// The page reads its files with fetch, which a page opened from the disk (file://) isn't allowed to do.
//   node scripts/serve.mjs [port]
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve('.');
const port = Number(process.argv[2] ?? 8000);
const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jsonl': 'application/x-ndjson; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.gif': 'image/gif',
};

createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = join(root, normalize(path));
    if (!file.startsWith(root)) return response.writeHead(403).end();
    try {
        if (statSync(file).isDirectory()) file = join(file, 'index.html');
        statSync(file);
    } catch {
        return response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
    }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    createReadStream(file).pipe(response);
}).listen(port, () => console.log(`The page: http://localhost:${port}/`));
