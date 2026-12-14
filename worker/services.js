/*
 * Страницы услуг /services/<slug>?lang=ru|kz|en. HTML собирает воркер из services-content.js:
 * каждая услуга получает свой адрес, заголовок, описание и разметку для поисковиков.
 * Скриптов главной (калькулятор, игры, 3D) здесь нет, поэтому страницы лёгкие.
 */
import { SERVICES, TIERS, UI } from './services-content.js';
import { SITE, LANGS, langFromQuery, canonicalLang } from './seo.js';

const PATH = '/services/';

// Русская версия без ?lang=, как и на главной (см. canonicalLang в seo.js).
export function serviceUrl(slug, l) {
  const c = canonicalLang(l);
  return SITE + PATH + slug + (c ? '?lang=' + c.url : '');
}

export function findService(pathname) {
  const m = pathname.match(/^\/services\/([a-z0-9-]+)\/?$/);
  return m ? SERVICES.find((s) => s.slug === m[1]) || null : null;
}

export function serviceSlugs() {
  return SERVICES.map((s) => s.slug);
}

function money(n, cur, lang) {
  const loc = lang === 'en' ? 'en-US' : 'ru-RU';
  const s = n.toLocaleString(loc).replace(/\u00a0|\u202f/g, ' ');
  return cur === 'usd' ? '$' + s : s + ' ₸';
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Ссылки на страницы услуг для главной: воркер вставляет их в [data-seo-services].
export function serviceLinksHtml(l) {
  const code = l ? l.code : 'ru';
  const q = l ? '?lang=' + l.url : '';
  return SERVICES.map((s) => `<li><a href="${PATH}${s.slug}${q}">${esc(s[code].name)}</a></li>`).join('');
}

export function servicesTitle(l) {
  return UI[l ? l.code : 'ru'].more;
}

export function handleService(request, env, url, svc) {
  const l = langFromQuery(url);
  const lang = l ? l.code : 'ru';
  const t = UI[lang];
  const c = svc[lang];
  const tier = TIERS[svc.tier];
  const q = l ? '?lang=' + l.url : '';
  const home = '/' + q;
  const canonical = serviceUrl(svc.slug, l);
  const meta = LANGS[lang];
  const price = lang === 'en' ? money(tier.usd, 'usd', lang) : money(tier.kzt, 'kzt', lang) + ' / ' + money(tier.usd, 'usd', lang);

  const alternates = Object.values(LANGS)
    .map((x) => `<link rel="alternate" hreflang="${x.code}" href="${serviceUrl(svc.slug, x)}">`)
    .concat(`<link rel="alternate" hreflang="x-default" href="${serviceUrl(svc.slug)}">`)
    .join('\n  ');

  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service',
        '@id': canonical + '#service',
        name: c.name,
        serviceType: c.name,
        description: c.description,
        url: canonical,
        inLanguage: lang,
        provider: { '@id': SITE + '/#studio' },
        areaServed: { '@type': 'Country', name: 'Kazakhstan' },
        offers: {
          '@type': 'Offer',
          priceCurrency: lang === 'en' ? 'USD' : 'KZT',
          price: String(lang === 'en' ? tier.usd : tier.kzt),
          priceSpecification: { '@type': 'PriceSpecification', minPrice: lang === 'en' ? tier.usd : tier.kzt, priceCurrency: lang === 'en' ? 'USD' : 'KZT' },
        },
      },
      {
        '@type': 'ProfessionalService',
        '@id': SITE + '/#studio',
        name: 'ttx.dev',
        url: SITE + '/',
        telephone: '+77782528476',
        address: { '@type': 'PostalAddress', addressCountry: 'KZ' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.home, item: SITE + home },
          { '@type': 'ListItem', position: 2, name: t.services, item: SITE + home.replace(/^\/$/, '/') + '#services' },
          { '@type': 'ListItem', position: 3, name: c.name, item: canonical },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: c.faq.map(([qq, a]) => ({ '@type': 'Question', name: qq, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };

  const others = SERVICES.filter((s) => s !== svc)
    .map((s) => `<li><a href="${PATH}${s.slug}${q}">${esc(s[lang].name)}</a></li>`)
    .join('');
  const langs = Object.values(LANGS)
    .map((x) => `<a href="${PATH}${svc.slug}?lang=${x.url}" hreflang="${x.code}" lang="${x.code}"${x.code === lang ? ' aria-current="true"' : ''}>${x.label}</a>`)
    .join('');

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(c.title)}</title>
  <meta name="description" content="${esc(c.description)}">
  <link rel="canonical" href="${canonical}">
  ${alternates}
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta name="theme-color" content="#141619">
  <meta name="color-scheme" content="dark">
  <meta property="og:site_name" content="ttx.dev">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${esc(c.title)}">
  <meta property="og:description" content="${esc(c.description)}">
  <meta property="og:image" content="${SITE}/assets/img/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="${meta.locale}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/png" href="/assets/img/apple-touch-icon.png">
  <link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500&family=Onest:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/assets/css/style.css">
  <link rel="stylesheet" href="/assets/css/cosmos.css">
  <link rel="stylesheet" href="/assets/css/service.css">
  <!-- место под счётчики аналитики -->
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body class="page-v3 page-service">
  <div class="cosmos-layer cosmos-layer--backdrop" aria-hidden="true"></div>
  <header class="srv-top">
    <div class="wrap srv-top__inner">
      <a class="srv-logo" href="${home}"><img src="/assets/img/apple-touch-icon.png" width="32" height="32" alt="">ttx.dev</a>
      <div class="langs srv-langs" role="group">${langs}</div>
      <a class="btn btn--primary srv-top__cta" href="${home}#calc">${esc(t.calc)}</a>
    </div>
  </header>

  <main id="main" class="srv">
    <div class="wrap">
      <nav class="srv-crumbs" aria-label="breadcrumbs"><a href="${home}">${esc(t.home)}</a><span aria-hidden="true">/</span><a href="${home}#services">${esc(t.services)}</a><span aria-hidden="true">/</span><span>${esc(c.name)}</span></nav>
      <h1>${esc(c.h1)}</h1>
      <p class="lead">${esc(c.lead)}</p>
      <p class="srv-cta"><a class="btn btn--primary" href="${home}#calc">${esc(t.calc)}</a><a class="btn btn--dl" href="https://t.me/ttx_dev" target="_blank" rel="noopener">${esc(t.write)}</a></p>
    </div>

    <section class="section">
      <div class="wrap srv-grid">
        <div class="srv-card">
          <h2>${esc(t.included)}</h2>
          <ul class="srv-list">${c.included.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="srv-card">
          <h2>${esc(t.examples)}</h2>
          <ul class="srv-list">${c.examples.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <h2>${esc(t.price)}</h2>
        <dl class="srv-price">
          <div><dt>${esc(t.priceFrom)}</dt><dd>${esc(price)}</dd></div>
          <div><dt>${esc(t.term)}</dt><dd>${esc(tier.term[lang])}</dd></div>
        </dl>
        <p class="note">${esc(t.priceNote)}</p>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <h2>${esc(t.process)}</h2>
        <ol class="srv-steps">${t.steps.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('')}</ol>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <h2>${esc(t.faq)}</h2>
        ${c.faq.map(([qq, a]) => `<details class="srv-faq"><summary>${esc(qq)}</summary><p>${esc(a)}</p></details>`).join('\n        ')}
      </div>
    </section>

    <section class="section section--last">
      <div class="wrap srv-final">
        <h2>${esc(t.ctaH)}</h2>
        <p class="sub">${esc(t.ctaSub)}</p>
        <p class="srv-cta"><a class="btn btn--primary" href="${home}#brief">${esc(t.calc)}</a><a class="btn btn--dl" href="https://t.me/ttx_dev" target="_blank" rel="noopener">${esc(t.write)}</a></p>
        <h3>${esc(t.other)}</h3>
        <ul class="srv-other">${others}</ul>
      </div>
    </section>
  </main>

  <footer class="footer"><div class="wrap"><p>© ${new Date().getUTCFullYear()} ttx.dev</p></div></footer>
  <!-- аналитика: метки источника, Яндекс Метрика (номер в config.js) -->
  <script src="/assets/js/config.js"></script>
  <script src="/assets/js/analytics.js"></script>
</body>
</html>
`;

  return new Response(request.method === 'HEAD' ? null : html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Language': lang,
      'Cache-Control': 'public, max-age=600',
    },
  });
}
