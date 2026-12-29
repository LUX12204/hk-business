// Aperçu local : npm start, puis http://localhost:4173
import { createServer } from 'node:http';
import { createReadStream, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const projet = join(dirname(fileURLToPath(import.meta.url)), '..'), base = join(projet, 'site');
const port = +process.env.PORT || 4173;
// mêmes en-têtes de sécurité qu'en ligne (HTTPS obligatoire mis à part)
const entetes = Object.fromEntries(JSON.parse(readFileSync(join(projet, 'vercel.json'), 'utf8')).headers[0].headers.filter(h => !/Strict-Transport/.test(h.key)).map(h => [h.key, h.value]));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml' };
createServer(async (q, r) => {
  let code = 200, f;
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    f = normalize(join(base, u));
    if (!f.startsWith(base)) throw 0;
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    await stat(f);
  } catch { code = 404; f = join(base, '404.html'); }
  r.writeHead(code, { ...entetes, 'Content-Type': types[extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  createReadStream(f).pipe(r);
}).listen(port, '127.0.0.1', () => console.log(`Site HK Business : http://localhost:${port}`));
