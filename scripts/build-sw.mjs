// Генерация service worker после сборки Vite.
// Все файлы из dist/ попадают в предкэш, поэтому приложение работает офлайн.
// Версия кэша вычисляется по содержимому файлов: новая сборка — новый кэш.
import { createHash } from 'node:crypto';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

async function walk(dir, base = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...(await walk(path.join(dir, entry.name), rel)));
    } else if (entry.isFile()) {
      if (rel === 'sw.js' || rel.endsWith('.map')) continue;
      files.push(rel);
    }
  }
  return files;
}

const files = (await walk(dist)).sort();
if (!files.includes('index.html')) {
  console.error('Не найден dist/index.html — сначала выполните vite build.');
  process.exit(1);
}

const hash = createHash('sha256');
for (const rel of files) {
  const full = path.join(dist, rel);
  const info = await stat(full);
  hash.update(`${rel}:${info.size}:`);
  hash.update(await readFile(full));
}
const version = hash.digest('hex').slice(0, 12);
const cacheName = `tildash-${version}`;

// './' и './index.html' оба ведут на главную страницу: добавляем index.html первым,
// а './' оставляем для навигационных запросов в корень области видимости.
const precache = Array.from(new Set(['./index.html', ...files.map((f) => `./${f.replace(/\\/g, '/')}`)]));

const sw = `// Сгенерировано автоматически скриптом scripts/build-sw.mjs. Не редактируйте вручную.
const CACHE_NAME = ${JSON.stringify(cacheName)};
const PRECACHE_URLS = ${JSON.stringify(precache, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('tildash-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Навигация: всегда отдаём сохранённую оболочку приложения (маршрутизация в hash).
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then((cached) => cached || fetch(request).catch(() => caches.match('./index.html'))),
    );
    return;
  }

  // Остальные файлы: сначала кэш, затем сеть с сохранением ответа.
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    }),
  );
});
`;

await writeFile(path.join(dist, 'sw.js'), sw, 'utf8');
console.log(`sw.js собран: ${cacheName}, файлов в предкэше: ${precache.length}`);
