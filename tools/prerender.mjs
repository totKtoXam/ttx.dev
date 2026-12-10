/*
 * Готовит тексты главной для роботов: открывает сайт в Chromium на трёх языках
 * и сохраняет то, что рисует JS, в worker/prerender/{ru,kk,en}.json.
 * Воркер вставляет эти тексты в HTML главной, а app.js после загрузки перерисовывает их как обычно.
 *
 * Запуск из корня репозитория (нужен playwright):
 *   node tools/prerender.mjs
 * Перезапускайте после правок в assets/js/i18n/*.js, data.js или вёрстке index.html.
 * На GitHub это делает .github/workflows/prerender.yml после каждого пуша в main.
 */
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';

// require, а не import: так находится и глобально установленный playwright (NODE_PATH)
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = process.cwd();
const LANGS = { ru: 'ru', kk: 'kz', en: 'en' };
// contacts не берём: там почта, которую сайт специально не кладёт в исходники
const RENDER = ['pains', 'svc-dev', 'svc-consult', 'svc-after', 'svc-after-note', 'projects', 'process', 'tiers', 'price-users', 'price-data', 'operation-note'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const body = await readFile(join(ROOT, path.endsWith('/') ? path + 'index.html' : path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || (path.endsWith('/') ? TYPES['.html'] : 'application/octet-stream') });
    res.end(body);
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch();
await mkdir(join(ROOT, 'worker/prerender'), { recursive: true });
try {
  for (const [lang, code] of Object.entries(LANGS)) {
    const page = await browser.newPage();
    // внешние скрипты (three.js, шрифты) для текстов не нужны
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await page.goto(base + '?lang=' + code, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('[data-render="tiers"]')?.children.length > 0, null, { timeout: 15000 });
    const out = await page.evaluate((names) => {
      const render = {};
      for (const n of names) {
        const el = document.querySelector('[data-render="' + n + '"]');
        if (el && el.innerHTML.trim()) render[n] = el.innerHTML.trim();
      }
      const i18n = {};
      for (const el of document.querySelectorAll('main [data-i18n]')) {
        const k = el.getAttribute('data-i18n');
        if (!(k in i18n)) i18n[k] = el.innerHTML;
      }
      return { render, i18n };
    }, RENDER);
    const missing = RENDER.filter((n) => !out.render[n]);
    if (missing.length) console.warn(lang + ': пусто в ' + missing.join(', '));
    await writeFile(join(ROOT, 'worker/prerender', lang + '.json'), JSON.stringify(out, null, 1) + '\n');
    console.log(lang + ': ' + Object.keys(out.render).length + ' блоков, ' + Object.keys(out.i18n).length + ' строк');
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
