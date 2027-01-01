// Publishes the site as one self-contained Worker, with the files in public/ inside it.
//   CLOUDFLARE_API_TOKEN=... node tools/deploy.mjs [--public] [--dry-run]
// --public makes the edition for everyone: a separate site and database, with no online rooms.
// `wrangler deploy` works too wherever Cloudflare's separate asset upload is reachable.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const args = process.argv.slice(2), open = args.includes('--public');
const PUBLIC = { name: '3ala-6araf-lsani', database_id: '' }; // fill in once its own database is created
const dir = open ? '.build/public' : '.build', up = open ? '../..' : '..';
const swap = {
  '/edition.js': () => 'export const ONLINE = false;\n',
  '/index.html': (html) => html.replace('على شاشة وحدة أو أونلاين مع الربع', 'على شاشة وحدة مع الربع').replaceAll('9ad-3en.', `${PUBLIC.name}.`),
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const files = {};
for (const entry of readdirSync(join(root, 'public'), { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name), url = `/${relative(join(root, 'public'), path)}`;
  const body = open && swap[url] ? Buffer.from(swap[url](readFileSync(path, 'utf8'))) : readFileSync(path);
  files[url] = {
    type: TYPES[extname(path)] ?? 'text/plain; charset=utf-8',
    etag: `"${createHash('sha256').update(body).digest('hex').slice(0, 20)}"`,
    body: body.toString('base64'),
  };
}
mkdirSync(join(root, dir), { recursive: true });
writeFileSync(join(root, dir, 'index.js'), `import worker from '${up}/src/index.js';
${open ? '' : "export { Room } from '../src/room.js';"}
const FILES = ${JSON.stringify(files)};
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
export default {
  ...worker,
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) return worker.fetch(request, env, ctx);
    const file = FILES[pathname === '/' ? '/index.html' : pathname];
    if (!file) return new Response('الصفحة غير موجودة', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const headers = { 'content-type': file.type, etag: file.etag, 'cache-control': pathname.startsWith('/fonts/') ? 'public, max-age=31536000' : 'no-cache' };
    if (request.headers.get('if-none-match')?.includes(file.etag)) return new Response(null, { status: 304, headers });
    return new Response(request.method === 'HEAD' ? null : bytes(file.body), { headers });
  },
};
`);
const config = JSON.parse(readFileSync(join(root, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
delete config.assets;
delete config.$schema;
config.main = 'index.js';
if (open) {
  config.name = PUBLIC.name;
  Object.assign(config.d1_databases[0], { database_name: PUBLIC.name, database_id: PUBLIC.database_id || 'not-created' });
  delete config.durable_objects;
  delete config.migrations;
}
config.d1_databases[0].migrations_dir = `${up}/migrations`;
writeFileSync(join(root, dir, 'wrangler.json'), JSON.stringify(config, null, 2));
if (open && !PUBLIC.database_id && !args.includes('--dry-run')) throw new Error('The public edition needs its own database first. Create it and fill in PUBLIC.database_id.');
execFileSync('npx', ['wrangler', 'deploy', '--config', `${dir}/wrangler.json`, ...args.filter((a) => a !== '--public')], { cwd: root, stdio: 'inherit' });
