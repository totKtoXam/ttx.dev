/*
 * SEO на стороне воркера.
 *
 *   /robots.txt    правила для роботов и ссылка на карту сайта
 *   /sitemap.xml   карта сайта с языковыми версиями (hreflang)
 *   / и /index.html  до отдачи HTML подставляет язык из ?lang=: <html lang>, title, description,
 *                  Open Graph и canonical, а также тексты блоков, которые рисует JS
 *                  (worker/prerender/*.json, их готовит tools/prerender.mjs). Роботы без JS
 *                  (Яндекс, соцсети, мессенджеры) сразу видят весь текст на нужном языке.
 *   /services/*    страницы услуг, см. services.js
 *
 * Тексты meta повторяют meta.* из assets/js/i18n/*.js: при правке там поправьте и здесь.
 */

import { serviceLinksHtml, servicesTitle, serviceSlugs, serviceUrl } from './services.js';
import PRE_RU from './prerender/ru.json';
import PRE_KK from './prerender/kk.json';
import PRE_EN from './prerender/en.json';

export const SITE = 'https://ttxdev.kz';
const PRERENDER = { ru: PRE_RU, kk: PRE_KK, en: PRE_EN };

export const LANGS = {
  ru: {
    code: 'ru',
    url: 'ru',
    label: 'Рус',
    locale: 'ru_RU',
    title: 'ttx.dev, студия разработки программ на заказ',
    description: 'Пишем программы для бизнеса на заказ: CRM и учётные системы, личные кабинеты, Telegram-боты, интеграции с 1С, мобильные приложения. Цена считается по открытой формуле прямо на сайте.',
    ogDescription: 'CRM и учётные системы, кабинеты клиентов, боты и интеграции под процессы вашего бизнеса. Посчитайте цену на сайте.',
  },
  kk: {
    code: 'kk',
    url: 'kz',
    label: 'Қаз',
    locale: 'kk_KZ',
    title: 'ttx.dev, бизнеске арналған бағдарламалар студиясы',
    description: 'Бизнеске арналған бағдарламаларды тапсырыспен жазамыз: CRM және есеп жүйелері, жеке кабинеттер, Telegram-боттар, 1С-пен интеграциялар, мобильді қосымшалар. Баға сайттағы ашық формуламен есептеледі.',
    ogDescription: 'Бизнесіңіздің процестеріне арналған CRM және есеп жүйелері, клиент кабинеттері, боттар мен интеграциялар. Бағаны сайтта есептеп көріңіз.',
  },
  en: {
    code: 'en',
    url: 'en',
    label: 'Eng',
    locale: 'en_GB',
    title: 'ttx.dev, a custom software studio for business',
    description: 'We build custom software for business: CRM and accounting systems, client portals, Telegram bots, 1C integrations, mobile apps. The price is calculated by an open formula right on the site.',
    ogDescription: 'CRM and accounting systems, client portals, bots and integrations built around how your business works. Estimate the price on the site.',
  },
};

export function langFromQuery(url) {
  const v = String(url.searchParams.get('lang') || '').toLowerCase();
  if (v === 'kz' || v === 'kk') return LANGS.kk;
  if (v === 'ru') return LANGS.ru;
  if (v === 'en') return LANGS.en;
  return null;
}

// Русская версия живёт на корне: / и /?lang=ru отдают один и тот же текст, поэтому
// canonical и hreflang="ru" у неё всегда без ?lang=, иначе Google считает их копиями
// и сам выбирает каноническую. ?lang=ru остаётся рабочим для переключателя языка.
export function canonicalLang(l) {
  return l && l.code !== 'ru' ? l : null;
}

function pageUrl(l) {
  const c = canonicalLang(l);
  return SITE + '/' + (c ? '?lang=' + c.url : '');
}

export function handleRobots() {
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /tg-webhook',
    'Disallow: /scores',
    '',
    'Sitemap: ' + SITE + '/sitemap.xml',
    '',
  ].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
  });
}

export function handleSitemap() {
  const alternates = Object.values(LANGS)
    .map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${xmlEscape(pageUrl(l))}"/>`)
    .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/>`)
    .join('\n');
  const entry = (loc, priority) => `  <url>
    <loc>${xmlEscape(loc)}</loc>
${alternates}
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
  const urls = [entry(SITE + '/', '1.0')].concat(
    Object.values(LANGS).filter(canonicalLang).map((l) => entry(pageUrl(l), '0.9'))
  );
  for (const slug of serviceSlugs()) {
    const base = SITE + '/services/' + slug;
    const alt = Object.values(LANGS)
      .map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${xmlEscape(serviceUrl(slug, l))}"/>`)
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${base}"/>`)
      .join('\n');
    for (const loc of [base].concat(Object.values(LANGS).filter(canonicalLang).map((l) => serviceUrl(slug, l)))) {
      urls.push(`  <url>\n    <loc>${xmlEscape(loc)}</loc>\n${alt}\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`);
    }
  }
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
  });
}

/*
 * Главная: отдаём статику и, если в адресе есть ?lang=, меняем meta под язык.
 * Без ?lang= страница остаётся русской x-default с canonical на корень.
 */
export async function handleHome(request, env, url) {
  const res = await env.ASSETS.fetch(request);
  const type = res.headers.get('Content-Type') || '';
  if (!res.ok || !type.includes('text/html')) return res;

  const l = langFromQuery(url);
  const canonical = pageUrl(l);

  const setContent = (value) => ({ element(el) { el.setAttribute('content', value); } });
  const setHref = (value) => ({ element(el) { el.setAttribute('href', value); } });

  const pre = PRERENDER[l ? l.code : 'ru'] || PRERENDER.ru;
  const html = (value) => ({ element(el) { el.setInnerContent(value, { html: true }); } });

  let rw = new HTMLRewriter()
    .on('link[rel="canonical"]', setHref(canonical))
    .on('meta[property="og:url"]', setContent(canonical))
    .on('[data-seo-services]', html(serviceLinksHtml(l)))
    .on('[data-seo-services-title]', html(servicesTitle(l)))
    .on('[data-render]', {
      element(el) {
        const v = pre.render[el.getAttribute('data-render')];
        if (v) el.setInnerContent(v, { html: true });
      },
    });
  // русский текст уже лежит в разметке, переводим только kk и en
  if (l && l.code !== 'ru') {
    rw = rw.on('main [data-i18n]', {
      element(el) {
        const v = pre.i18n[el.getAttribute('data-i18n')];
        if (v != null) el.setInnerContent(v, { html: true });
      },
    });
  }

  if (l) {
    const others = Object.values(LANGS).filter((x) => x !== l).map((x) => x.locale);
    rw = rw
      .on('html', { element(el) { el.setAttribute('lang', l.code); } })
      .on('title', { element(el) { el.setInnerContent(l.title); } })
      .on('meta[name="description"]', setContent(l.description))
      .on('meta[property="og:title"]', setContent(l.title))
      .on('meta[property="og:description"]', setContent(l.ogDescription))
      .on('meta[name="twitter:title"]', setContent(l.title))
      .on('meta[name="twitter:description"]', setContent(l.ogDescription))
      .on('meta[property="og:locale"]', setContent(l.locale))
      .on('meta[property="og:locale:alternate"]', {
        element(el) {
          const next = others.shift();
          if (next) el.setAttribute('content', next); else el.remove();
        },
      });
  }

  const out = rw.transform(res);
  const headers = new Headers(out.headers);
  headers.set('Content-Language', l ? l.code : 'ru');
  return new Response(out.body, { status: out.status, statusText: out.statusText, headers });
}

function xmlEscape(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
