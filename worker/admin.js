/*
 * Админка заявок ttx.dev (/admin) — работает в браузере и как Telegram Mini App.
 * Палитра и типографика ttx.dev (Onest, чернила #2B3FB8 / #9AAAFF, бумага/графит, маркер #FFE866),
 * цветовое кодирование всех статусов/уровней/ценовых категорий, фильтры, свайп-перевод на мобильных.
 * Файлы в приложении и БД не хранятся — ссылки ведут прямо на сообщение в Telegram.
 */

const FAVICON_LINK = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='.5' y='.5' width='31' height='31' rx='6.6' fill='%23FCFCFB' stroke='%23D9DBDF'/%3E%3Cpath fill='%231E2126' d='M14.73 25.58Q12.83 25.58 11.56 25.12Q10.29 24.65 9.65 23.56Q9 22.46 9 20.54L9 14.05L6.76 14.05L6.76 10.47L9 10.47L9 6.42L13.02 6.42L13.02 10.47L16.31 10.47L16.31 14.05L13.02 14.05L13.02 19.97Q13.02 20.91 13.36 21.46Q13.69 22 14.92 22L16.17 22L16.17 25.58L14.73 25.58Z'/%3E%3Cpath fill='%232B3FB8' d='M22.59 24.12Q21.39 24.51 20.61 24.48Q19.84 24.45 18.9 23.8Q17.81 22.69 18.17 21.56Q18.54 20.41 20.14 19.3Q21.25 18.62 21.77 18.59Q22.3 18.57 23.36 19.01Q25.24 20.18 25.02 21.6Q24.82 23.01 22.59 24.12Z'/%3E%3C/svg%3E" />`;

const LOGO_SVG = `<svg class="brand-icon" viewBox="0 0 32 32" aria-hidden="true"><rect x=".75" y=".75" width="30.5" height="30.5" rx="8" fill="var(--brand-bg)" stroke="var(--line)" stroke-width="1.5"/><path fill="var(--text)" d="M14.73 25.58Q12.83 25.58 11.56 25.12Q10.29 24.65 9.65 23.56Q9 22.46 9 20.54L9 14.05L6.76 14.05L6.76 10.47L9 10.47L9 6.42L13.02 6.42L13.02 10.47L16.31 10.47L16.31 14.05L13.02 14.05L13.02 19.97Q13.02 20.91 13.36 21.46Q13.69 22 14.92 22L16.17 22L16.17 25.58L14.73 25.58Z"/><path fill="var(--ink)" d="M22.59 24.12Q21.39 24.51 20.61 24.48Q19.84 24.45 18.9 23.8Q17.81 22.69 18.17 21.56Q18.54 20.41 20.14 19.3Q21.25 18.62 21.77 18.59Q22.3 18.57 23.36 19.01Q25.24 20.18 25.02 21.6Q24.82 23.01 22.59 24.12Z"/></svg>`;

const THEME_INIT_SCRIPT = `<script>
try {
  var tg = window.Telegram && window.Telegram.WebApp;
  var saved = localStorage.getItem('ttx:admin-theme');
  var th = saved === 'light' || saved === 'dark'
    ? saved
    : (tg && tg.colorScheme ? tg.colorScheme : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  document.documentElement.setAttribute('data-theme', th);
} catch (e) {}
</script>`;

const SHARED_TOKENS = `
  :root {
    --paper: #141619;
    --sheet: #1B1E22;
    --sheet-2: #22262C;
    --text: #E4E5E8;
    --pencil: #9A9EA6;
    --line: #2C2F35;
    --ink: #9AAAFF;
    --ink-solid: #2B3FB8;
    --ink-soft: rgba(154, 170, 255, .14);
    --marker: rgba(255, 232, 102, .22);
    --marker-text: #F7E99B;
    --ok: #34D399;
    --bad: #FF8A80;
    --bad-soft: rgba(255, 138, 128, .14);
    --brand-bg: #1B1E22;

    /* Цвета 8 статусов (тёмная тема) */
    --st-new: #6C9BFF;       --st-new-bg: rgba(108, 155, 255, .14);
    --st-estimate: #38BDF8;  --st-estimate-bg: rgba(56, 189, 248, .14);
    --st-negotiate: #FBBF24; --st-negotiate-bg: rgba(251, 191, 36, .14);
    --st-contract: #FB923C;  --st-contract-bg: rgba(251, 146, 60, .14);
    --st-mvp: #C084FC;       --st-mvp-bg: rgba(192, 132, 252, .15);
    --st-dev: #818CF8;       --st-dev-bg: rgba(129, 140, 248, .15);
    --st-warranty: #2DD4BF;  --st-warranty-bg: rgba(45, 212, 191, .14);
    --st-done: #34D399;      --st-done-bg: rgba(52, 211, 153, .14);

    /* Цвета уровней сложности */
    --lvl-simple: #34D399;   --lvl-simple-bg: rgba(52, 211, 153, .13);
    --lvl-medium: #FBBF24;   --lvl-medium-bg: rgba(251, 191, 36, .13);
    --lvl-complex: #FB7185;  --lvl-complex-bg: rgba(251, 113, 133, .14);

    /* Цвета ценовых категорий */
    --price-low: #6EE7B7;    --price-low-bg: rgba(52, 211, 153, .14);
    --price-mid: #F7E99B;    --price-mid-bg: rgba(255, 232, 102, .22);
    --price-high: #FDBA74;   --price-high-bg: rgba(251, 146, 60, .20);

    /* Цвета служебных тегов */
    --tag-card: #C084FC;     --tag-card-bg: rgba(192, 132, 252, .14);
    --tag-disc: #F472B6;     --tag-disc-bg: rgba(244, 114, 182, .14);
    --tag-tz: #38BDF8;       --tag-tz-bg: rgba(56, 189, 248, .14);
    --tag-kp: #9AAAFF;       --tag-kp-bg: rgba(154, 170, 255, .14);
    --tag-geo: #94A3B8;      --tag-geo-bg: rgba(148, 163, 184, .12);

    --font: 'Onest', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    --safe-top: calc(var(--tg-safe-area-inset-top, env(safe-area-inset-top, 0px)) + var(--tg-content-safe-area-inset-top, 0px));
    --safe-bottom: var(--tg-safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
    color-scheme: dark;
  }

  :root[data-theme="light"] {
    --paper: #FCFCFB;
    --sheet: #FFFFFF;
    --sheet-2: #F3F4F6;
    --text: #1E2126;
    --pencil: #62666E;
    --line: #E2E3E6;
    --ink: #2B3FB8;
    --ink-solid: #2B3FB8;
    --ink-soft: rgba(43, 63, 184, .09);
    --marker: #FFE866;
    --marker-text: #1E2126;
    --ok: #15803D;
    --bad: #B42318;
    --bad-soft: rgba(180, 35, 24, .10);
    --brand-bg: #FCFCFB;

    /* Цвета 8 статусов (светлая тема) */
    --st-new: #2B3FB8;       --st-new-bg: rgba(43, 63, 184, .10);
    --st-estimate: #0369A1;  --st-estimate-bg: rgba(3, 105, 161, .10);
    --st-negotiate: #A16207; --st-negotiate-bg: rgba(202, 138, 4, .12);
    --st-contract: #C2410C;  --st-contract-bg: rgba(194, 65, 12, .10);
    --st-mvp: #7E22CE;       --st-mvp-bg: rgba(126, 34, 206, .10);
    --st-dev: #4338CA;       --st-dev-bg: rgba(67, 56, 202, .10);
    --st-warranty: #0F766E;  --st-warranty-bg: rgba(15, 118, 110, .10);
    --st-done: #15803D;      --st-done-bg: rgba(21, 128, 61, .11);

    --lvl-simple: #15803D;   --lvl-simple-bg: rgba(21, 128, 61, .10);
    --lvl-medium: #A16207;   --lvl-medium-bg: rgba(202, 138, 4, .12);
    --lvl-complex: #BE123C;  --lvl-complex-bg: rgba(190, 18, 60, .10);

    --price-low: #15803D;    --price-low-bg: rgba(21, 128, 61, .11);
    --price-mid: #1E2126;    --price-mid-bg: #FFE866;
    --price-high: #9A3412;   --price-high-bg: rgba(234, 88, 12, .15);

    --tag-card: #7E22CE;     --tag-card-bg: rgba(126, 34, 206, .10);
    --tag-disc: #BE185D;     --tag-disc-bg: rgba(190, 24, 93, .10);
    --tag-tz: #0369A1;       --tag-tz-bg: rgba(3, 105, 161, .10);
    --tag-kp: #2B3FB8;       --tag-kp-bg: rgba(43, 63, 184, .10);
    --tag-geo: #475569;      --tag-geo-bg: rgba(71, 85, 105, .10);

    color-scheme: light;
  }
`;

export function renderLoginHtml({ botUsername, error } = {}) {
  const botTag = botUsername ? '@' + escapeHtml(botUsername) : 'боту';
  const errHtml = error ? `<div class="err" role="alert">${escapeHtml(error)}</div>` : '';
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Вход — Заявки ttx.dev</title>
  ${FAVICON_LINK}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  ${THEME_INIT_SCRIPT}
  <style>
    ${SHARED_TOKENS}
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: var(--tg-viewport-stable-height, 100svh);
      display: grid;
      place-items: center;
      padding: calc(20px + var(--safe-top)) 16px calc(24px + var(--safe-bottom));
      background: var(--paper);
      color: var(--text);
      font: 400 14px/1.5 var(--font);
      -webkit-font-smoothing: antialiased;
    }
    .card {
      width: min(380px, 100%);
      background: var(--sheet);
      border: 1px solid var(--line);
      border-radius: 16px;
      padding: 24px 22px;
    }
    .head { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .brand-icon { width: 38px; height: 38px; flex: none; }
    h1 { margin: 0; font-size: 17px; font-weight: 600; letter-spacing: -0.01em; }
    .sub { font-size: 12.5px; color: var(--pencil); margin-top: 1px; }
    p.desc { margin: 0 0 18px; color: var(--pencil); font-size: 13.5px; line-height: 1.5; }
    .tg-btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      width: 100%; min-height: 44px; padding: 10px 16px; border: 0; border-radius: 11px;
      background: var(--ink-solid); color: #fff; font: 600 14px/1 var(--font); cursor: pointer;
    }
    .tg-btn:hover { opacity: .92; }
    .tg-btn:disabled { opacity: .55; cursor: wait; }
    .tg-btn svg { width: 17px; height: 17px; }
    .status { margin-top: 12px; font-size: 13px; color: var(--ink); min-height: 18px; text-align: center; }
    .status a { color: var(--ink); }
    .hint {
      margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line);
      font-size: 12.5px; color: var(--pencil); line-height: 1.5;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace; font-size: 12px;
      background: var(--sheet-2); border: 1px solid var(--line); padding: 1px 6px; border-radius: 6px; color: var(--text);
    }
    .err {
      margin-bottom: 14px; background: var(--bad-soft); color: var(--bad);
      padding: 9px 12px; border-radius: 10px; font-size: 13px;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="head">
      ${LOGO_SVG}
      <div>
        <h1>Заявки ttx.dev</h1>
        <div class="sub">Вход через Telegram</div>
      </div>
    </div>
    <p class="desc">Пароль не нужен. Подтвердите вход в боте, и страница откроется сама.</p>
    ${errHtml}
    <button type="button" class="tg-btn" id="loginBtn">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 5 2 12.5l7 1M21 5l-2.5 15L9 13.5M21 5 9 13.5m0 0V19l3.25-3.25"/></svg>
      Войти через Telegram
    </button>
    <div class="status" id="status" role="status" aria-live="polite"></div>
    <div class="hint">
      Или отправьте <code>/admin</code> ${botTag} — бот пришлёт кнопку Mini App и одноразовую ссылку для браузера.
    </div>
  </main>

  <script>
    const btn = document.getElementById('loginBtn');
    const st = document.getElementById('status');
    let pollTimer = null;

    (async () => {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (!tg || !tg.initData) return;
      tg.ready();
      tg.expand();
      btn.disabled = true;
      st.textContent = 'Проверяем сессию Telegram…';
      try {
        const res = await fetch('/admin/auth/webapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: tg.initData }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error === 'unauthorized' ? 'У этого аккаунта нет доступа к заявкам.' : (data.error || 'HTTP ' + res.status));
        }
        tg.HapticFeedback?.notificationOccurred('success');
        location.replace('/admin');
      } catch (err) {
        tg.HapticFeedback?.notificationOccurred('error');
        btn.disabled = false;
        st.textContent = err.message;
      }
    })();

    btn.addEventListener('click', async () => {
      btn.disabled = true;
      st.textContent = 'Создаём запрос на вход…';
      clearInterval(pollTimer);
      try {
        const res = await fetch('/admin/auth/start', { method: 'POST' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);

        window.open(data.tg_url, '_blank', 'noopener');
        st.innerHTML = 'Нажмите <b>Start</b> в Telegram.<br><a href="' + data.tg_url + '" target="_blank" rel="noopener">Открыть бота ещё раз</a>';

        const deadline = Date.now() + 5 * 60 * 1000;
        pollTimer = setInterval(async () => {
          if (Date.now() > deadline) {
            clearInterval(pollTimer);
            btn.disabled = false;
            st.textContent = 'Время ожидания истекло. Попробуйте ещё раз.';
            return;
          }
          try {
            const p = await fetch('/admin/auth/poll?token=' + encodeURIComponent(data.token), { cache: 'no-store' });
            const pd = await p.json().catch(() => ({}));
            if (pd.approved) {
              clearInterval(pollTimer);
              st.textContent = 'Вход подтверждён, открываем…';
              location.replace('/admin');
            }
          } catch {}
        }, 1500);
      } catch (err) {
        btn.disabled = false;
        st.textContent = 'Ошибка: ' + err.message;
      }
    });
  </script>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Ссылки на сервисы проекта для меню «Сервисы» и блока аналитики.
const CF_ACCOUNT = '39148cef2920911ed2eb27c94b298b09';
const METRIKA_ID = '114999504';

// Логотипы: Telegram, Cloudflare и GitHub из Simple Icons (оригинальные знаки и цвета брендов),
// у Метрики и hoster.kz берём их собственные favicon, при ошибке загрузки показываем букву.
const SI = (d, color) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="' + color + '" d="' + d + '"/></svg>';
const LOGOS = {
  telegram: SI('M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z', '#26A5E4'),
  cloudflare: SI('M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727', '#F38020'),
  github: SI('M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12', 'currentColor'),
  metrika: '<img src="https://metrika.yandex.ru/favicon.ico" alt="" width="20" height="20" loading="lazy" referrerpolicy="no-referrer" data-fallback="М">',
  hoster: '<img src="https://hoster.kz/favicon.ico" alt="" width="20" height="20" loading="lazy" referrerpolicy="no-referrer" data-fallback="H">',
};

const SERVICE_LINKS = [
  { group: 'Аналитика', items: [
    { logo: 'metrika', title: 'Яндекс Метрика', sub: 'Сводка, источники, время на сайте', href: 'https://metrika.yandex.ru/dashboard?id=' + METRIKA_ID },
    { logo: 'metrika', title: 'Вебвизор', sub: 'Записи визитов', href: 'https://metrika.yandex.ru/stat/visor?id=' + METRIKA_ID },
    { logo: 'cloudflare', title: 'Cloudflare Web Analytics', sub: 'Посещения и скорость сайта', href: 'https://dash.cloudflare.com/' + CF_ACCOUNT + '/web-analytics' },
  ] },
  { group: 'Сервисы', items: [
    { logo: 'telegram', title: 'Telegram-бот', sub: '@ttxdev_orders_bot, заявки и вход', href: 'https://t.me/ttxdev_orders_bot' },
    { logo: 'cloudflare', title: 'Cloudflare: хостинг', sub: 'Воркер ttxdev, деплой и логи', href: 'https://dash.cloudflare.com/' + CF_ACCOUNT + '/workers/services/view/ttxdev/production' },
    { logo: 'cloudflare', title: 'Cloudflare: DNS', sub: 'Записи зоны ttxdev.kz', href: 'https://dash.cloudflare.com/' + CF_ACCOUNT + '/ttxdev.kz/dns/records' },
    { logo: 'cloudflare', title: 'Cloudflare: база D1', sub: 'ttxdev-db, заявки и рейтинг', href: 'https://dash.cloudflare.com/' + CF_ACCOUNT + '/workers/d1' },
    { logo: 'hoster', title: 'hoster.kz', sub: 'Регистрация домена ttxdev.kz', href: 'https://hoster.kz/' },
    { logo: 'github', title: 'GitHub', sub: 'Код сайта и админки', href: 'https://github.com/totKtoXam/ttx.dev' },
  ] },
];

const EXT_ICON = '<svg class="ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';

function renderServiceLinks(groups, compact) {
  return groups
    .map((g) =>
      (compact ? '' : '<div>') +
      '<div class="' + (compact ? 'side-title' : 'dlg-block-title') + '">' + escapeHtml(g.group) + '</div>' +
      '<div class="link-list' + (compact ? ' is-compact' : '') + '">' +
      g.items
        .map((i) =>
          '<a class="link-item" href="' + escapeHtml(i.href) + '" target="_blank" rel="noopener" data-ext>' +
          '<span class="logo" data-logo="' + i.logo + '">' + LOGOS[i.logo] + '</span>' +
          '<span class="link-text"><b>' + escapeHtml(i.title) + '</b>' + (compact ? '' : '<small>' + escapeHtml(i.sub) + '</small>') + '</span>' +
          EXT_ICON + '</a>'
        )
        .join('') +
      '</div>' +
      (compact ? '' : '</div>')
    )
    .join('');
}

export function renderAdminHtml(statuses, session) {
  const statusesJson = JSON.stringify(statuses).replace(/</g, '\\u003c');
  const userName = session && session.name ? escapeHtml(session.name) : '';

  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Заявки — ttx.dev</title>
  ${FAVICON_LINK}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  ${THEME_INIT_SCRIPT}
  <style>
    ${SHARED_TOKENS}

    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: var(--tg-viewport-stable-height, 100svh);
      background: var(--paper);
      color: var(--text);
      font: 400 14px/1.45 var(--font);
      font-variant-numeric: tabular-nums;
      -webkit-font-smoothing: antialiased;
      -webkit-tap-highlight-color: transparent;
    }

    .app {
      max-width: 820px;
      margin: 0 auto;
      padding: calc(12px + var(--safe-top)) 14px calc(86px + var(--safe-bottom));
    }
    @media (min-width: 820px) {
      .app { padding: 20px 24px 52px; }
    }

    /* Header */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .brand { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .brand-icon { width: 36px; height: 36px; flex: none; }
    .brand-title { font-size: 16px; font-weight: 700; letter-spacing: -0.015em; line-height: 1.2; }
    .brand-sub { font-size: 12.5px; color: var(--pencil); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .top-actions { display: flex; align-items: center; gap: 6px; flex: none; }
    .icon-btn {
      width: 36px; height: 36px; border-radius: 10px;
      border: 1px solid transparent; background: transparent; color: var(--pencil);
      display: grid; place-items: center; cursor: pointer; transition: background .15s, color .15s;
    }
    .icon-btn:hover { background: var(--sheet); color: var(--text); border-color: var(--line); }
    .icon-btn.is-active { background: var(--ink-soft); color: var(--ink); }
    .icon-btn svg { width: 18px; height: 18px; }
    body.is-tg-webapp .logout-form { display: none; }

    /* Navigation tabs (с цветами по группам и ровными счётчиками везде) */
    .bottom-nav {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 30;
      background: color-mix(in srgb, var(--sheet) 95%, transparent);
      backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border-top: 1px solid var(--line);
      padding: 6px 6px calc(6px + var(--safe-bottom));
      display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 2px;
    }
    .nav-item {
      --tab-c: var(--ink);
      --tab-bg: var(--ink-soft);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 3px; padding: 4px 2px; border: 0; background: transparent;
      color: var(--pencil); font: 500 11px/1.15 var(--font); cursor: pointer; min-width: 0;
    }
    .nav-item[data-tab="all"]    { --tab-c: var(--ink);         --tab-bg: var(--ink-soft); }
    .nav-item[data-tab="new"]    { --tab-c: var(--st-estimate); --tab-bg: var(--st-estimate-bg); }
    .nav-item[data-tab="active"] { --tab-c: var(--st-mvp);      --tab-bg: var(--st-mvp-bg); }
    .nav-item[data-tab="done"]   { --tab-c: var(--st-done);     --tab-bg: var(--st-done-bg); }

    .nav-pill {
      position: relative; width: 52px; height: 28px; border-radius: 999px;
      display: grid; place-items: center; transition: background .15s, color .15s;
    }
    .nav-pill svg { width: 18px; height: 18px; }
    .nav-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
    .nav-count {
      position: absolute; top: -2px; right: 2px;
      min-width: 17px; height: 17px; padding: 0 5px; border-radius: 999px;
      background: var(--sheet-2); color: var(--pencil); border: 1px solid var(--line);
      font-size: 10px; font-weight: 700; line-height: 1;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .nav-item[aria-current="page"] { color: var(--tab-c); font-weight: 600; }
    .nav-item[aria-current="page"] .nav-pill { background: var(--tab-bg); color: var(--tab-c); }
    .nav-item[aria-current="page"] .nav-count {
      background: var(--tab-c); color: var(--paper); border-color: transparent;
    }

    @media (min-width: 820px) {
      .bottom-nav {
        position: static; background: var(--sheet); border: 1px solid var(--line);
        border-radius: 12px; padding: 4px; margin-bottom: 12px; backdrop-filter: none;
      }
      .nav-item {
        flex-direction: row; gap: 7px; padding: 8px 10px; border-radius: 9px; font-size: 13px;
      }
      .nav-item[aria-current="page"] { background: var(--tab-bg); color: var(--tab-c); }
      .nav-pill { width: auto; height: auto; background: transparent !important; display: inline-flex; }
      .nav-count {
        position: static; min-width: 20px; height: 20px; padding: 0 6px; font-size: 11px;
        margin-left: 2px;
      }
    }

    /* Summary card */
    .summary-card {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 15px; background: var(--sheet); border: 1px solid var(--line);
      border-radius: 14px; margin-bottom: 12px;
    }
    .summary-left { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .summary-left svg { width: 18px; height: 18px; color: var(--pencil); flex: none; }
    .summary-main { font-size: 14px; font-weight: 500; line-height: 1.3; }
    .summary-sub { font-size: 12.5px; color: var(--pencil); margin-top: 2px; }
    .summary-num {
      flex: none; padding: 6px 12px; border-radius: 10px;
      background: var(--sheet-2); border: 1px solid var(--line);
      font-size: 12.5px; color: var(--pencil); display: flex; align-items: baseline; gap: 5px;
    }
    .summary-num b { font-size: 18px; font-weight: 700; color: var(--text); line-height: 1; }

    /* Search + Filters */
    .search-bar {
      display: flex; gap: 8px; align-items: center; margin-bottom: 10px;
    }
    .search-box { position: relative; flex: 1 1 auto; display: flex; align-items: center; }
    .search-box svg {
      position: absolute; left: 12px; width: 16px; height: 16px; color: var(--pencil); pointer-events: none;
    }
    .search-input {
      width: 100%; min-height: 40px; padding: 8px 34px 8px 36px;
      border-radius: 11px; border: 1px solid var(--line); background: var(--sheet);
      color: var(--text); font: inherit; font-size: 13.5px;
    }
    .search-input:focus { outline: 2px solid var(--ink); outline-offset: -1px; }
    .search-clear {
      position: absolute; right: 6px; width: 28px; height: 28px; border: 0;
      background: transparent; color: var(--pencil); border-radius: 7px; cursor: pointer;
      display: none; place-items: center;
    }
    .search-clear.is-show { display: grid; }
    .search-clear:hover { color: var(--text); background: var(--sheet-2); }

    .filter-toggle-btn {
      flex: none; min-height: 40px; padding: 0 12px; border-radius: 11px;
      border: 1px solid var(--line); background: var(--sheet); color: var(--text);
      font: 500 13px/1 var(--font); display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
    }
    .filter-toggle-btn svg { width: 15px; height: 15px; color: var(--pencil); }
    .filter-toggle-btn.has-filters { border-color: var(--ink); color: var(--ink); background: var(--ink-soft); }
    .filter-toggle-btn.has-filters svg { color: var(--ink); }

    .filters-panel {
      display: none;
      background: var(--sheet); border: 1px solid var(--line); border-radius: 13px;
      padding: 12px; margin-bottom: 12px;
      flex-direction: column; gap: 10px;
    }
    .filters-panel.is-open { display: flex; }
    .filters-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
      gap: 8px;
    }
    .flt-field label {
      display: block; font-size: 11px; font-weight: 600; letter-spacing: 0.04em;
      text-transform: uppercase; color: var(--pencil); margin-bottom: 4px;
    }
    .flt-select {
      width: 100%; min-height: 36px; padding: 6px 9px; border-radius: 9px;
      border: 1px solid var(--line); background: var(--paper); color: var(--text);
      font: 500 13px/1.2 var(--font); cursor: pointer;
    }
    .flt-flags {
      display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
      padding-top: 6px; border-top: 1px solid var(--line);
    }
    .flag-chip {
      min-height: 30px; padding: 4px 10px; border-radius: 999px;
      border: 1px solid var(--line); background: var(--paper); color: var(--pencil);
      font: 500 12px/1 var(--font); cursor: pointer;
    }
    .flag-chip[aria-pressed="true"] {
      border-color: var(--flag-c, var(--ink));
      background: var(--flag-bg, var(--ink-soft));
      color: var(--flag-c, var(--ink));
      font-weight: 600;
    }
    .flag-chip[data-flag="tz"]   { --flag-c: var(--tag-tz);   --flag-bg: var(--tag-tz-bg); }
    .flag-chip[data-flag="kp"]   { --flag-c: var(--tag-kp);   --flag-bg: var(--tag-kp-bg); }
    .flag-chip[data-flag="card"] { --flag-c: var(--tag-card); --flag-bg: var(--tag-card-bg); }
    .flag-chip[data-flag="disc"] { --flag-c: var(--tag-disc); --flag-bg: var(--tag-disc-bg); }
    .reset-btn {
      margin-left: auto; padding: 4px 9px; border: 0; background: transparent;
      color: var(--bad); font: 500 12px/1 var(--font); cursor: pointer;
    }
    .reset-btn:hover { text-decoration: underline; }

    /* Stage chips (у каждого этапа свой цвет + точка + счётчик) */
    .stage-strip {
      display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none;
      margin-bottom: 14px; padding-bottom: 2px; -webkit-overflow-scrolling: touch;
    }
    .stage-strip::-webkit-scrollbar { display: none; }
    .chip {
      --sc: var(--ink); --sbg: var(--ink-soft);
      flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px;
      min-height: 32px; padding: 5px 11px; border-radius: 999px;
      border: 1px solid var(--line); background: var(--sheet); color: var(--pencil);
      font: 500 12.5px/1 var(--font); cursor: pointer; white-space: nowrap;
      transition: border-color .15s, background .15s, color .15s;
    }
    .chip .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--sc); flex: none; }
    .chip .cnt {
      padding: 1px 6px; border-radius: 999px; background: var(--sheet-2);
      font-size: 11px; font-weight: 600; color: var(--pencil);
    }
    .chip:hover { color: var(--text); border-color: var(--sc); }
    .chip[aria-pressed="true"] {
      background: var(--sbg); border-color: var(--sc); color: var(--sc); font-weight: 600;
    }
    .chip[aria-pressed="true"] .cnt { background: var(--sc); color: var(--paper); }

    /* Привязка цветов к каждому из 8 статусов */
    [data-st="new"]       { --sc: var(--st-new);       --sbg: var(--st-new-bg); }
    [data-st="estimate"]  { --sc: var(--st-estimate);  --sbg: var(--st-estimate-bg); }
    [data-st="negotiate"] { --sc: var(--st-negotiate); --sbg: var(--st-negotiate-bg); }
    [data-st="contract"]  { --sc: var(--st-contract);  --sbg: var(--st-contract-bg); }
    [data-st="mvp"]       { --sc: var(--st-mvp);       --sbg: var(--st-mvp-bg); }
    [data-st="dev"]       { --sc: var(--st-dev);       --sbg: var(--st-dev-bg); }
    [data-st="warranty"]  { --sc: var(--st-warranty);  --sbg: var(--st-warranty-bg); }
    [data-st="done"]      { --sc: var(--st-done);      --sbg: var(--st-done-bg); }

    .section-label {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
      color: var(--pencil); margin: 4px 2px 10px;
    }
    .swipe-hint { font-weight: 400; text-transform: none; letter-spacing: 0; opacity: .75; display: none; }
    @media (pointer: coarse) { .swipe-hint { display: inline; } }

    /* Swipe wrapper + Order cards */
    .cards { display: flex; flex-direction: column; gap: 10px; }
    .swipe-shell {
      position: relative;
      border-radius: 14px;
      overflow: hidden;
      background: var(--sheet-2);
    }
    .swipe-bg {
      position: absolute; inset: 0;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 18px; pointer-events: none; font-size: 13px; font-weight: 600;
    }
    .swipe-side {
      display: inline-flex; align-items: center; gap: 6px; opacity: 0; transition: opacity .12s;
    }
    .swipe-side.is-next { color: var(--next-c, var(--ok)); }
    .swipe-side.is-prev { color: var(--prev-c, var(--pencil)); }
    .swipe-shell.swiping-right .swipe-side.is-next { opacity: 1; }
    .swipe-shell.swiping-left  .swipe-side.is-prev { opacity: 1; }

    .order-card {
      position: relative; z-index: 1;
      background: var(--sheet); border: 1px solid var(--line); border-radius: 14px;
      padding: 13px 15px 12px 18px; cursor: pointer;
      transition: transform .18s ease, border-color .15s;
      touch-action: pan-y;
      will-change: transform;
    }
    .order-card.is-dragging { transition: none; }
    .order-card::before {
      content: ""; position: absolute; left: 0; top: 10px; bottom: 10px;
      width: 3.5px; border-radius: 0 3px 3px 0; background: var(--sc, var(--ink));
    }
    .order-card:hover { border-color: color-mix(in srgb, var(--sc, var(--ink)) 55%, var(--line)); }

    .card-top {
      display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px;
    }
    .card-eyebrow {
      font-size: 11px; font-weight: 500; letter-spacing: 0.04em; text-transform: uppercase; color: var(--pencil);
    }
    .card-right-top { display: flex; align-items: center; gap: 6px; flex: none; }
    .badge {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600;
      background: var(--sbg, var(--ink-soft)); color: var(--sc, var(--ink)); white-space: nowrap;
    }
    .badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .chev { width: 15px; height: 15px; color: var(--pencil); opacity: .7; }

    .card-main {
      display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 6px;
    }
    .card-client { font-size: 15.5px; font-weight: 600; letter-spacing: -0.01em; color: var(--text); line-height: 1.3; }
    .card-company { font-size: 12.5px; color: var(--pencil); margin-top: 1px; }

    .card-sum {
      flex: none; font-size: 13px; font-weight: 700; padding: 3px 8px; border-radius: 7px; white-space: nowrap;
    }
    .card-sum[data-price="low"]  { background: var(--price-low-bg);  color: var(--price-low); }
    .card-sum[data-price="mid"]  { background: var(--price-mid-bg);  color: var(--price-mid); }
    .card-sum[data-price="high"] { background: var(--price-high-bg); color: var(--price-high); }
    .card-sum[data-price="none"] { background: transparent; color: var(--pencil); font-weight: 500; font-size: 12.5px; padding: 0; }

    .card-task {
      font-size: 13px; color: var(--pencil); display: -webkit-box;
      -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      margin-bottom: 10px; line-height: 1.45;
    }

    .card-tags {
      display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-bottom: 10px;
    }
    .file-pill {
      display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 8px;
      background: var(--ink-soft); color: var(--ink); text-decoration: none;
      font-size: 12px; font-weight: 500; max-width: 100%;
    }
    .file-pill:hover { opacity: .85; }
    .file-pill svg { width: 13px; height: 13px; flex: none; }
    .file-pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .tag-pill {
      padding: 3px 7px; border: 0; border-radius: 6px;
      background: var(--tbg, var(--sheet-2)); color: var(--tc, var(--pencil));
      font: 500 11.5px/1.2 var(--font); cursor: pointer;
    }
    .tag-pill:hover { filter: brightness(1.15); }
    .tag-pill[data-kind="lvl-simple"]  { --tc: var(--lvl-simple);  --tbg: var(--lvl-simple-bg); }
    .tag-pill[data-kind="lvl-medium"]  { --tc: var(--lvl-medium);  --tbg: var(--lvl-medium-bg); }
    .tag-pill[data-kind="lvl-complex"] { --tc: var(--lvl-complex); --tbg: var(--lvl-complex-bg); }
    .tag-pill[data-kind="card"]        { --tc: var(--tag-card);    --tbg: var(--tag-card-bg); }
    .tag-pill[data-kind="disc"]        { --tc: var(--tag-disc);    --tbg: var(--tag-disc-bg); }
    .tag-pill[data-kind="tz"]          { --tc: var(--tag-tz);      --tbg: var(--tag-tz-bg); }
    .tag-pill[data-kind="kp"]          { --tc: var(--tag-kp);      --tbg: var(--tag-kp-bg); }
    .tag-pill[data-kind="geo"]         { --tc: var(--tag-geo);     --tbg: var(--tag-geo-bg); }
    .tag-pill[data-st]                 { --tc: var(--sc);          --tbg: var(--sbg); }

    /* Кнопки быстрого перевода статусов на карточке */
    .card-actions {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding-top: 9px; border-top: 1px solid color-mix(in srgb, var(--line) 75%, transparent);
    }
    .step-btn {
      display: inline-flex; align-items: center; gap: 5px;
      min-height: 32px; padding: 5px 10px; border-radius: 8px;
      border: 1px solid var(--line); background: var(--sheet-2); color: var(--pencil);
      font: 500 12.5px/1 var(--font); cursor: pointer; transition: filter .15s, border-color .15s;
    }
    .step-btn:hover { color: var(--text); border-color: var(--sc, var(--pencil)); }
    .step-btn.is-next {
      margin-left: auto;
      background: var(--sbg, var(--ink-soft));
      border-color: color-mix(in srgb, var(--sc, var(--ink)) 45%, transparent);
      color: var(--sc, var(--ink));
      font-weight: 600;
    }
    .step-btn.is-next:hover { filter: brightness(1.1); }
    .step-btn:disabled { opacity: .45; cursor: wait; }
    .step-btn svg { width: 14px; height: 14px; }
    .done-pill {
      margin-left: auto; font-size: 12px; font-weight: 600; color: var(--st-done);
      display: inline-flex; align-items: center; gap: 4px;
    }

    .empty-state {
      text-align: center; padding: 44px 20px; color: var(--pencil);
      background: var(--sheet); border: 1px solid var(--line); border-radius: 14px; font-size: 13.5px;
    }

    /* Native Modal Dialog (modern-web-guidance: dialog + prevent-page-scroll-under-modal-dialog) */
    dialog {
      border: 1px solid var(--line); border-radius: 16px; background: var(--sheet); color: var(--text);
      padding: 0; width: min(560px, calc(100vw - 20px));
      max-height: calc(var(--tg-viewport-stable-height, 90svh) - 24px - var(--safe-top));
      box-shadow: 0 24px 64px rgba(0, 0, 0, .55);
    }
    dialog[open] { display: flex; flex-direction: column; }
    dialog:modal { overscroll-behavior: contain; }
    dialog::backdrop {
      background: rgba(8, 10, 14, .68); backdrop-filter: blur(3px);
      overflow: hidden; overscroll-behavior: contain;
    }

    .dlg-head {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 15px 18px; border-bottom: 1px solid var(--line);
    }
    .dlg-head h1 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
    .dlg-sub { font-size: 12px; color: var(--pencil); margin-top: 2px; }
    .dlg-body {
      padding: 16px 18px calc(18px + var(--safe-bottom));
      overflow-y: auto; display: flex; flex-direction: column; gap: 16px;
    }
    .dlg-block-title {
      font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
      color: var(--pencil); margin: 0 0 8px;
    }
    .status-controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .select-input {
      flex: 1 1 170px; min-height: 38px; padding: 7px 10px; border-radius: 10px;
      border: 1px solid var(--line); background: var(--paper); color: var(--text);
      font: 500 13.5px/1.2 var(--font); cursor: pointer;
    }
    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      min-height: 38px; padding: 7px 12px; border-radius: 10px;
      border: 1px solid var(--line); background: var(--sheet-2); color: var(--text);
      font: 500 13px/1 var(--font); cursor: pointer; text-decoration: none;
    }
    .btn:hover { border-color: var(--pencil); }
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .btn-ink { background: var(--ink-solid); border-color: transparent; color: #fff; }
    .btn-ink:hover { opacity: .92; }

    .info-card {
      background: var(--paper); border: 1px solid var(--line); border-radius: 12px;
      padding: 10px 13px; display: flex; flex-direction: column; gap: 8px;
    }
    .info-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 13.5px; }
    .info-k { color: var(--pencil); flex: none; font-size: 13px; }
    .info-v { text-align: right; color: var(--text); word-break: break-word; }
    .info-v a { color: var(--ink); text-decoration: none; }
    .info-v a:hover { text-decoration: underline; }

    .task-text {
      background: var(--paper); border: 1px solid var(--line); border-radius: 12px;
      padding: 12px 13px; white-space: pre-wrap; word-break: break-word; font-size: 13.5px; line-height: 1.5;
    }
    .hist-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    .hist-list li {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      font-size: 12.5px; color: var(--pencil); padding: 6px 10px;
      background: var(--paper); border: 1px solid var(--line); border-radius: 9px;
    }

    .toast {
      position: fixed; left: 50%; bottom: calc(78px + var(--safe-bottom));
      transform: translateX(-50%) translateY(8px);
      padding: 9px 14px; border-radius: 10px; background: var(--text); color: var(--paper);
      font-size: 13px; font-weight: 500; opacity: 0; pointer-events: none;
      transition: opacity .18s, transform .18s; z-index: 99; white-space: nowrap;
      max-width: calc(100vw - 32px); overflow: hidden; text-overflow: ellipsis;
    }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    @media (min-width: 820px) { .toast { bottom: 22px; } }

    /* Боковое меню (только десктоп; на мобильном остаётся нижняя навигация) */
    .sidebar { display: contents; }
    .sidebar > :not(.bottom-nav) { display: none; }
    .side-title {
      font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
      color: var(--pencil); margin: 18px 10px 6px;
    }
    .side-brand { display: flex; align-items: center; gap: 11px; padding: 4px 8px 6px; }
    .side-btn {
      width: 100%; display: flex; align-items: center; gap: 10px;
      min-height: 38px; padding: 8px 10px; border: 0; border-radius: 9px;
      background: transparent; color: var(--text); font: 500 13.5px/1.2 var(--font); cursor: pointer; text-align: left;
    }
    .side-btn:hover { background: var(--sheet-2); }
    .side-btn svg { width: 18px; height: 18px; color: var(--pencil); flex: none; margin: 0 4px; }
    .sidebar .side-btn { padding: 6px 8px; gap: 10px; }
    .side-foot { margin-top: auto; padding-top: 12px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 2px; }

    @media (min-width: 1100px) {
      .shell { display: grid; grid-template-columns: 264px minmax(0, 1fr); min-height: 100vh; }
      body.has-detail .shell { grid-template-columns: 264px minmax(0, 1fr) 480px; }
      .sidebar {
        display: flex; flex-direction: column; gap: 2px;
        position: sticky; top: 0; height: 100vh; overflow-y: auto;
        padding: 18px 12px; background: var(--sheet); border-right: 1px solid var(--line);
      }
      .sidebar > :not(.bottom-nav) { display: revert; }
      .sidebar > .side-brand, .sidebar > .side-foot, .sidebar > .link-list { display: flex; }
      .sidebar .bottom-nav {
        position: static; display: flex; flex-direction: column; gap: 2px;
        background: transparent; border: 0; padding: 0; margin: 0; border-radius: 0;
      }
      .sidebar .nav-item { justify-content: flex-start; width: 100%; padding: 8px 10px; font-size: 13.5px; }
      .sidebar .nav-pill { display: contents; }
      .sidebar .nav-pill svg { order: 0; }
      .sidebar .nav-label { order: 1; flex: 1; text-align: left; }
      .sidebar .nav-count { order: 2; margin-left: auto; }
      .app { max-width: 1240px; width: 100%; padding: 22px 32px 48px; }
      .topbar .brand-icon, #statsBtn, #servicesBtn, #themeToggle, .topbar .logout-form { display: none; }
      .topbar .brand-title { font-size: 22px; }
      .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); align-items: start; }
      body.has-detail .cards { grid-template-columns: 1fr; }
      .toast { bottom: 22px; }

      /* Карточка заявки открывается панелью справа, список остаётся виден */
      #orderDialog.is-docked {
        position: fixed; inset: 0 0 0 auto; margin: 0; width: 480px; height: 100vh; max-height: none;
        border-radius: 0; border-width: 0 0 0 1px; box-shadow: -12px 0 40px rgba(0, 0, 0, .18);
      }
    }
    .order-card.is-selected { border-color: var(--sc, var(--ink)); box-shadow: 0 0 0 1px var(--sc, var(--ink)) inset; }

    /* На телефоне карточка заявки, аналитика и сервисы выезжают снизу листом */
    @media (max-width: 819px) {
      dialog:not(.confirm-dialog):modal {
        margin: auto 0 0; width: 100%; max-width: 100%;
        max-height: calc(var(--tg-viewport-stable-height, 100svh) - 28px - var(--safe-top));
        border-radius: 20px 20px 0 0; border-width: 1px 0 0;
        animation: sheet-up .22s ease-out;
      }
      dialog:not(.confirm-dialog) .dlg-head::before {
        content: ""; position: absolute; left: 50%; top: 6px; width: 36px; height: 4px;
        margin-left: -18px; border-radius: 2px; background: var(--line);
      }
      dialog:not(.confirm-dialog) .dlg-head { position: relative; padding-top: 18px; }
    }
    @keyframes sheet-up { from { transform: translateY(40px); opacity: .6; } to { transform: none; opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { dialog { animation: none !important; } }

    /* Мобильная шапка остаётся видна при прокрутке */
    @media (max-width: 819px) {
      .topbar {
        position: sticky; top: 0; z-index: 20; margin: 0 -14px 12px; padding: calc(8px + var(--safe-top)) 14px 8px;
        background: color-mix(in srgb, var(--paper) 92%, transparent);
        backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      }
      .app { padding-top: 0; }
      #themeToggle, #statsBtn, .topbar .logout-form { display: none; }
    }
    @media (min-width: 820px) { .sheet-settings { display: none; } }

    /* Переключатель вида и канбан */
    .section-label { flex-wrap: wrap; }
    .section-label .swipe-hint { margin-right: auto; }
    .view-toggle {
      display: inline-flex; padding: 3px; gap: 2px; border-radius: 10px;
      background: var(--sheet); border: 1px solid var(--line); text-transform: none; letter-spacing: 0;
    }
    .view-toggle button {
      display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 4px 10px;
      border: 0; border-radius: 7px; background: transparent; color: var(--pencil);
      font: 500 12.5px/1 var(--font); cursor: pointer;
    }
    .view-toggle button svg { width: 15px; height: 15px; }
    .view-toggle button[aria-pressed="true"] { background: var(--ink-soft); color: var(--ink); font-weight: 600; }
    body.view-kanban .swipe-hint, body.view-kanban #stageStrip { display: none !important; }
    body.view-kanban .cards { display: block; }
    @media (min-width: 1100px) { body.view-kanban .app { max-width: none; } }

    .kanban {
      display: grid; grid-auto-flow: column; grid-auto-columns: minmax(268px, 1fr);
      gap: 12px; overflow-x: auto; padding-bottom: 10px; align-items: start;
      scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain;
    }
    @media (max-width: 819px) {
      .kanban { grid-auto-columns: 84vw; margin: 0 -14px; padding: 0 14px 10px; scroll-padding: 0 14px; }
    }
    .kb-col {
      scroll-snap-align: start;
      background: color-mix(in srgb, var(--sheet) 70%, var(--paper)); border: 1px solid var(--line);
      border-radius: 14px; display: flex; flex-direction: column; min-height: 140px;
      transition: border-color .15s, background .15s;
    }
    .kb-col.is-over { border-color: var(--sc); background: var(--sbg); }
    .kb-head {
      display: flex; align-items: center; gap: 8px; padding: 11px 12px 9px;
      border-bottom: 1px solid var(--line); position: relative;
    }
    .kb-head::before { content: ""; position: absolute; left: 12px; right: 12px; top: -1px; height: 3px; border-radius: 0 0 3px 3px; background: var(--sc); }
    .kb-head .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--sc); flex: none; }
    .kb-title { font-size: 13px; font-weight: 600; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .kb-count { font-size: 11.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: var(--sbg); color: var(--sc); }
    .kb-sum { font-size: 11.5px; color: var(--pencil); white-space: nowrap; }
    .kb-body { display: flex; flex-direction: column; gap: 8px; padding: 10px; flex: 1; }
    .kb-empty { font-size: 12.5px; color: var(--pencil); text-align: center; padding: 18px 6px; border: 1px dashed var(--line); border-radius: 10px; }
    .kb-card {
      background: var(--sheet); border: 1px solid var(--line); border-radius: 11px; padding: 10px 11px;
      cursor: pointer; display: flex; flex-direction: column; gap: 5px; position: relative;
      transition: border-color .15s, box-shadow .15s, opacity .15s;
    }
    .kb-card:hover { border-color: color-mix(in srgb, var(--sc) 55%, var(--line)); }
    .kb-card[draggable="true"] { cursor: grab; }
    .kb-card.is-dragging { opacity: .45; }
    .kb-card.is-selected { border-color: var(--sc); box-shadow: 0 0 0 1px var(--sc) inset; }
    .kb-card .card-eyebrow { font-size: 10.5px; }
    .kb-name { font-size: 14px; font-weight: 600; line-height: 1.3; }
    .kb-company { font-size: 12px; color: var(--pencil); margin-top: -3px; }
    .kb-task { font-size: 12.5px; color: var(--pencil); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.4; }
    .kb-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 3px; }
    .kb-foot .card-sum { font-size: 12px; }
    .kb-arrows { display: flex; gap: 4px; margin-left: auto; }
    .kb-arrow {
      width: 28px; height: 28px; border-radius: 8px; border: 1px solid var(--line); background: var(--sheet-2);
      color: var(--pencil); display: grid; place-items: center; cursor: pointer;
    }
    .kb-arrow:hover { color: var(--text); border-color: var(--pencil); }
    .kb-arrow svg { width: 14px; height: 14px; }
    .kb-arrow:disabled { opacity: .35; cursor: default; }

    /* Раздел «Аналитика» */
    .nav-item[data-page="analytics"] { --tab-c: var(--ink); --tab-bg: var(--ink-soft); }
    @media (min-width: 820px) and (max-width: 1099px) { .bottom-nav { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
    @media (min-width: 1100px) { .sidebar .nav-item[data-page] { display: none; } }
    .side-btn.is-active { background: var(--ink-soft); color: var(--ink); }
    .side-btn.is-active svg { color: var(--ink); }
    body.page-analytics #ordersPage { display: none; }
    .an-page { display: flex; flex-direction: column; gap: 14px; }
    .an-page[hidden] { display: none; }
    .an-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .an-links { display: flex; flex-wrap: wrap; gap: 6px; }
    .an-links .btn { min-height: 34px; padding: 4px 10px 4px 5px; font-size: 12.5px; gap: 7px; }
    .an-links .logo { width: 24px; height: 24px; border-radius: 6px; border: 0; background: transparent; }
    .an-links .logo svg, .an-links .logo img { width: 16px; height: 16px; }
    #anBody { display: flex; flex-direction: column; gap: 14px; }
    .an-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    @media (min-width: 700px) { .an-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (min-width: 1280px) { .an-kpis { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
    .an-kpi { background: var(--sheet); border: 1px solid var(--line); border-radius: 14px; padding: 13px 15px; min-width: 0; }
    .an-kpi span { display: block; font-size: 12px; color: var(--pencil); }
    .an-kpi b { display: block; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; margin-top: 4px; line-height: 1.1; }
    .an-kpi small { display: block; font-size: 11.5px; color: var(--pencil); margin-top: 4px; }
    .an-kpi.is-accent b { color: var(--ink); }
    .an-kpi.is-empty b { color: var(--pencil); }
    .an-card { background: var(--sheet); border: 1px solid var(--line); border-radius: 14px; padding: 15px 16px; min-width: 0; }
    .an-card h2 { margin: 0 0 12px; font-size: 14px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .an-card h2 small { font-size: 12px; font-weight: 400; color: var(--pencil); }
    .an-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
    @media (min-width: 900px) { .an-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    .an-bars { display: flex; flex-direction: column; gap: 10px; }
    .an-empty { font-size: 13px; color: var(--pencil); padding: 10px 0; }
    .an-banner {
      display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border-radius: 14px;
      background: var(--ink-soft); border: 1px solid color-mix(in srgb, var(--ink) 35%, transparent); font-size: 13.5px; line-height: 1.5;
    }
    .an-banner b { display: block; margin-bottom: 2px; }
    .an-banner ol { margin: 6px 0 0; padding-left: 18px; color: var(--pencil); }
    .an-banner code { background: var(--sheet); border: 1px solid var(--line); padding: 1px 5px; border-radius: 5px; color: var(--text); }
    .chart { position: relative; }
    .chart svg { display: block; width: 100%; height: 220px; touch-action: pan-y; }
    .chart .grid-line { stroke: var(--line); stroke-width: 1; vector-effect: non-scaling-stroke; }
    .chart .area { fill: var(--ink-soft); }
    .chart .line { fill: none; stroke: var(--ink); stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
    .chart .lead-bar { fill: var(--lead-c); }
    :root { --lead-c: #F7C948; }
    :root[data-theme="light"] { --lead-c: #E0A800; }
    .chart .hover-line { stroke: var(--pencil); stroke-width: 1; vector-effect: non-scaling-stroke; stroke-dasharray: 3 3; }
    .chart-axis { display: flex; justify-content: space-between; font-size: 11px; color: var(--pencil); margin-top: 6px; }
    .chart-legend { display: flex; gap: 14px; font-size: 12px; color: var(--pencil); font-weight: 400; }
    .chart-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 5px; vertical-align: -1px; }
    .chart-tip {
      position: absolute; top: 6px; pointer-events: none; background: var(--text); color: var(--paper);
      font-size: 12px; padding: 6px 9px; border-radius: 8px; white-space: nowrap; transform: translateX(-50%); display: none;
    }
    .chart-tip.show { display: block; }
    .an-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .an-table th { text-align: left; font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--pencil); padding: 0 10px 8px 0; white-space: nowrap; }
    .an-table td { padding: 9px 10px 9px 0; border-top: 1px solid var(--line); vertical-align: top; }
    .an-table td.num, .an-table th.num { text-align: right; white-space: nowrap; }
    .an-table .muted { color: var(--pencil); }
    .an-scroll { overflow-x: auto; }
    .seg { display: flex; height: 12px; border-radius: 6px; overflow: hidden; background: var(--sheet-2); margin-bottom: 14px; gap: 2px; }
    .seg i { display: block; height: 100%; }
    .seg-legend { display: flex; flex-direction: column; gap: 9px; font-size: 13px; }
    .seg-legend div { display: flex; align-items: center; gap: 8px; }
    .seg-legend .sw { width: 10px; height: 10px; border-radius: 3px; flex: none; }
    .seg-legend b { margin-left: auto; }
    .seg-legend small { color: var(--pencil); width: 48px; text-align: right; }

    /* Удаление заявки */
    .btn-danger { background: var(--bad-soft); color: var(--bad); border-color: color-mix(in srgb, var(--bad) 35%, transparent); }
    .btn-danger:hover { border-color: var(--bad); }
    .danger-zone { display: flex; justify-content: flex-end; padding-top: 4px; border-top: 1px solid var(--line); }
    .danger-zone .btn { margin-top: 12px; }
    .confirm-dialog { width: min(400px, calc(100vw - 32px)); }
    .confirm-body { padding: 22px 22px 18px; display: flex; flex-direction: column; gap: 10px; margin: 0; }
    .confirm-icon { width: 42px; height: 42px; border-radius: 12px; display: grid; place-items: center; background: var(--bad-soft); color: var(--bad); }
    .confirm-icon svg { width: 22px; height: 22px; }
    .confirm-body h2 { margin: 4px 0 0; font-size: 17px; font-weight: 600; }
    .confirm-body p { margin: 0; color: var(--pencil); font-size: 13.5px; line-height: 1.5; }
    .confirm-check { display: flex; align-items: center; gap: 8px; font-size: 13.5px; cursor: pointer; padding: 6px 0; }
    .confirm-check input { width: 17px; height: 17px; accent-color: var(--bad); }
    .confirm-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px; }

    /* Аналитика и сервисы */
    .link-list { display: flex; flex-direction: column; gap: 8px; }
    .link-list .btn { justify-content: center; text-decoration: none; }
    .link-item {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 11px 14px; border-radius: 12px; background: var(--sheet); border: 1px solid var(--line);
      color: var(--text); text-decoration: none; transition: border-color .15s;
    }
    .link-item:hover { border-color: var(--ink); }
    .link-item b { display: block; font-weight: 600; font-size: 14px; }
    .link-item small { display: block; color: var(--pencil); font-size: 12.5px; margin-top: 1px; }
    .link-item .ext { width: 16px; height: 16px; flex: none; color: var(--pencil); }
    .link-item { justify-content: flex-start; }
    .link-item .link-text { flex: 1; min-width: 0; }
    .logo {
      width: 34px; height: 34px; flex: none; border-radius: 9px; display: grid; place-items: center;
      background: var(--paper); border: 1px solid var(--line); color: var(--text); overflow: hidden;
    }
    .logo svg, .logo img { width: 20px; height: 20px; display: block; }
    .logo .logo-letter { font-weight: 700; font-size: 14px; }
    .logo[data-logo="metrika"] .logo-letter { color: #FC3F1D; }
    .link-list.is-compact { gap: 2px; }
    .link-list.is-compact .link-item { padding: 6px 8px; border: 0; background: transparent; border-radius: 9px; gap: 10px; }
    .link-list.is-compact .link-item:hover { background: var(--sheet-2); }
    .link-list.is-compact .logo { width: 26px; height: 26px; border-radius: 7px; }
    .link-list.is-compact .logo svg, .link-list.is-compact .logo img { width: 16px; height: 16px; }
    .link-list.is-compact .link-item b { font-weight: 500; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .link-list.is-compact .ext { opacity: 0; width: 14px; height: 14px; }
    .link-list.is-compact .link-item:hover .ext { opacity: 1; }
    .period-switch { display: flex; gap: 6px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    @media (min-width: 560px) { .kpi-grid { grid-template-columns: repeat(4, 1fr); } }
    .kpi { padding: 12px 14px; border-radius: 12px; background: var(--sheet); border: 1px solid var(--line); }
    .kpi b { display: block; font-size: 20px; font-weight: 700; letter-spacing: -0.02em; }
    .kpi span { font-size: 12px; color: var(--pencil); }
    .bar-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; font-size: 13.5px; }
    .bar-row .bar { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: var(--sheet-2); overflow: hidden; }
    .bar-row .bar i { display: block; height: 100%; background: var(--ink); border-radius: 3px; }
    .bar-row .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .stats-note { font-size: 13px; color: var(--pencil); line-height: 1.5; }
    .stats-note code { background: var(--sheet-2); border: 1px solid var(--line); padding: 1px 5px; border-radius: 5px; color: var(--text); }
  </style>
</head>
<body>
  <div class="shell">
  <aside class="sidebar" aria-label="Меню админки">
    <div class="side-brand">
      ${LOGO_SVG}
      <div>
        <div class="brand-title">ttx.dev</div>
        <div class="brand-sub">${userName ? userName + ' · ' : ''}админка</div>
      </div>
    </div>
    <div class="side-title">Заявки</div>
      <nav class="bottom-nav" id="bottomNav" aria-label="Разделы заявок">
        <button type="button" class="nav-item" data-tab="all" aria-current="page">
          <span class="nav-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/></svg>
            <span class="nav-count" id="cntAll">0</span>
          </span>
          <span class="nav-label">Все</span>
        </button>
        <button type="button" class="nav-item" data-tab="new">
          <span class="nav-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
            <span class="nav-count" id="cntNew">0</span>
          </span>
          <span class="nav-label">Новые</span>
        </button>
        <button type="button" class="nav-item" data-tab="active">
          <span class="nav-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>
            <span class="nav-count" id="cntActive">0</span>
          </span>
          <span class="nav-label">В работе</span>
        </button>
        <button type="button" class="nav-item" data-tab="done">
          <span class="nav-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <span class="nav-count" id="cntDone">0</span>
          </span>
          <span class="nav-label">Завершено</span>
        </button>
        <button type="button" class="nav-item" data-page="analytics">
          <span class="nav-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>
          </span>
          <span class="nav-label">Аналитика</span>
        </button>
      </nav>
    <div class="side-title">Инструменты</div>
    <button type="button" class="side-btn" id="sideStatsBtn">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>
      <span>Аналитика</span>
    </button>
    ${renderServiceLinks(SERVICE_LINKS, true)}
    <div class="side-foot">
      <button type="button" class="side-btn" id="sideThemeBtn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>
        <span id="sideThemeLabel">Тема</span>
      </button>
      <form method="POST" action="/admin/auth/logout" class="logout-form" style="margin:0">
        <button type="submit" class="side-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>
          <span>Выйти</span>
        </button>
      </form>
    </div>
  </aside>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        ${LOGO_SVG}
        <div>
          <div class="brand-title">Заявки</div>
          <div class="brand-sub" id="todayLabel">${userName ? userName + ' · ' : ''}ttx.dev</div>
        </div>
      </div>
      <div class="top-actions">
        <button type="button" class="icon-btn" id="themeToggle" aria-label="Сменить тему" title="Сменить тему">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>
        </button>
        <button type="button" class="icon-btn" id="statsBtn" aria-label="Аналитика" title="Аналитика">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>
        </button>
        <button type="button" class="icon-btn" id="servicesBtn" aria-label="Сервисы" title="Сервисы">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
        </button>
        <button type="button" class="icon-btn" id="refreshBtn" aria-label="Обновить" title="Обновить">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/></svg>
        </button>
        <form method="POST" action="/admin/auth/logout" class="logout-form" style="margin:0">
          <button type="submit" class="icon-btn" aria-label="Выйти" title="Выйти">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>
          </button>
        </form>
      </div>
    </header>


    <div id="ordersPage">
    <section class="summary-card" aria-label="Сводка">
      <div class="summary-left">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
        <div>
          <div class="summary-main" id="summaryMain">Загружаем заявки…</div>
          <div class="summary-sub" id="summarySub">Синхронизация с Telegram</div>
        </div>
      </div>
      <div class="summary-num" aria-label="Всего заявок">
        <span>всего</span>
        <b id="summaryTotal">0</b>
      </div>
    </section>

    <div class="search-bar">
      <div class="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" id="searchInput" class="search-input" placeholder="Поиск по клиенту, компании, задаче, #тегу…" aria-label="Поиск заявок" />
        <button type="button" class="search-clear" id="searchClear" aria-label="Очистить поиск">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <button type="button" class="filter-toggle-btn" id="filtersToggle" aria-expanded="false" aria-controls="filtersPanel">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
        <span>Фильтры</span>
        <span id="filtersBadge" style="display:none"></span>
      </button>
    </div>

    <section class="filters-panel" id="filtersPanel" aria-label="Фильтры по параметрам">
      <div class="filters-grid">
        <div class="flt-field">
          <label for="fltLevel">Уровень</label>
          <select id="fltLevel" class="flt-select">
            <option value="all">Все уровни</option>
            <option value="simple">Простой / Базовый</option>
            <option value="medium">Средний</option>
            <option value="complex">Сложный</option>
            <option value="none">Без расчёта</option>
          </select>
        </div>
        <div class="flt-field">
          <label for="fltPrice">Бюджет</label>
          <select id="fltPrice" class="flt-select">
            <option value="all">Любой бюджет</option>
            <option value="low">До 1 млн ₸</option>
            <option value="mid">1 – 2,5 млн ₸</option>
            <option value="high">От 2,5 млн ₸</option>
            <option value="none">Без расчёта</option>
          </select>
        </div>
        <div class="flt-field">
          <label for="fltLang">Язык</label>
          <select id="fltLang" class="flt-select">
            <option value="all">Все языки</option>
            <option value="ru">Русский</option>
            <option value="kk">Казахский</option>
            <option value="en">Английский</option>
          </select>
        </div>
        <div class="flt-field">
          <label for="fltCountry">Страна</label>
          <select id="fltCountry" class="flt-select">
            <option value="all">Все страны</option>
          </select>
        </div>
      </div>
      <div class="flt-flags">
        <button type="button" class="flag-chip" data-flag="tz" aria-pressed="false">С файлом ТЗ</button>
        <button type="button" class="flag-chip" data-flag="kp" aria-pressed="false">С PDF КП</button>
        <button type="button" class="flag-chip" data-flag="card" aria-pressed="false">По визитке</button>
        <button type="button" class="flag-chip" data-flag="disc" aria-pressed="false">Со скидкой</button>
        <button type="button" class="reset-btn" id="resetFiltersBtn" style="display:none">Сбросить всё</button>
      </div>
    </section>

    <div class="stage-strip" id="stageStrip" role="group" aria-label="Фильтр по этапу"></div>

    <div class="section-label">
      <span><span id="listHeading">Все заявки</span> · <span id="listCount"></span></span>
      <span class="swipe-hint">свайп ← / → меняет статус</span>
      <div class="view-toggle" role="group" aria-label="Вид">
        <button type="button" data-view="list" aria-pressed="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>Список
        </button>
        <button type="button" data-view="kanban" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="8" rx="1.5"/></svg>Канбан
        </button>
      </div>
    </div>

    <div class="cards" id="ordersList" aria-live="polite">
      <div class="empty-state">Загружаем заявки…</div>
    </div>
    </div>

    <section id="analyticsPage" class="an-page" hidden aria-label="Аналитика">
      <div class="an-head">
        <div class="period-switch view-toggle" role="group" aria-label="Период">
          <button type="button" data-days="7" aria-pressed="false">7 дней</button>
          <button type="button" data-days="30" aria-pressed="true">30 дней</button>
          <button type="button" data-days="90" aria-pressed="false">90 дней</button>
        </div>
        <div class="an-links">
          <a class="btn" href="https://metrika.yandex.ru/dashboard?id=${METRIKA_ID}" target="_blank" rel="noopener" data-ext><span class="logo" data-logo="metrika">${LOGOS.metrika}</span>Метрика</a>
          <a class="btn" href="https://metrika.yandex.ru/stat/visor?id=${METRIKA_ID}" target="_blank" rel="noopener" data-ext><span class="logo" data-logo="metrika">${LOGOS.metrika}</span>Вебвизор</a>
          <a class="btn" href="https://dash.cloudflare.com/${CF_ACCOUNT}/web-analytics" target="_blank" rel="noopener" data-ext><span class="logo" data-logo="cloudflare">${LOGOS.cloudflare}</span>Cloudflare</a>
        </div>
      </div>
      <div id="anBody"><div class="empty-state">Загружаем аналитику…</div></div>
    </section>
  </div>
  </div>

  <dialog id="orderDialog" closedby="any" aria-labelledby="dialogTitle">
    <div class="dlg-head">
      <div>
        <h1 id="dialogTitle">Заявка</h1>
        <div class="dlg-sub" id="dialogSub"></div>
      </div>
      <form method="dialog" style="margin:0">
        <button type="submit" class="icon-btn" aria-label="Закрыть">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </form>
    </div>
    <div class="dlg-body" id="dialogBody"></div>
  </dialog>

  <dialog id="servicesDialog" closedby="any" aria-labelledby="servicesTitle">
    <div class="dlg-head">
      <div>
        <h1 id="servicesTitle">Сервисы</h1>
        <div class="dlg-sub">Всё, на чём работает ttx.dev</div>
      </div>
      <form method="dialog" style="margin:0">
        <button type="submit" class="icon-btn" aria-label="Закрыть">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </form>
    </div>
    <div class="dlg-body">
      ${renderServiceLinks(SERVICE_LINKS)}
      <div class="sheet-settings">
        <div class="dlg-block-title">Настройки</div>
        <div class="link-list">
          <button type="button" class="btn" id="sheetThemeBtn"><span id="sheetThemeLabel">Тема</span></button>
          <form method="POST" action="/admin/auth/logout" class="logout-form" style="margin:0"><button type="submit" class="btn" style="width:100%">Выйти из админки</button></form>
        </div>
      </div>
    </div>
  </dialog>

  <dialog id="confirmDialog" class="confirm-dialog" aria-labelledby="confirmTitle">
    <form method="dialog" class="confirm-body">
      <div class="confirm-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>
      </div>
      <h2 id="confirmTitle">Удалить заявку?</h2>
      <p id="confirmText">Заявка пропадёт из админки и базы. Отменить это нельзя.</p>
      <label class="confirm-check"><input type="checkbox" id="confirmTg"> Удалить и сообщение в Telegram</label>
      <div class="confirm-actions">
        <button type="submit" value="cancel" class="btn" autofocus>Отмена</button>
        <button type="submit" value="delete" class="btn btn-danger" id="confirmDeleteBtn">Удалить</button>
      </div>
    </form>
  </dialog>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script>
    const STATUSES = ${statusesJson};
    const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.id, s]));
    const STATUS_BY_TAG = Object.fromEntries(STATUSES.map((s) => [s.tag, s.id]));

    const tgApp = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData
      ? window.Telegram.WebApp
      : null;
    if (tgApp) {
      document.body.classList.add('is-tg-webapp');
      tgApp.ready();
      tgApp.expand();
    }

    const todayStr = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
    document.getElementById('todayLabel').textContent = todayStr[0].toUpperCase() + todayStr.slice(1);

    let orders = [];
    let activeTab = 'all';
    let activeStage = 'all';
    let searchQuery = '';
    let activeOrderId = null;

    const filters = {
      level: 'all',
      price: 'all',
      lang: 'all',
      country: 'all',
      tz: false,
      kp: false,
      card: false,
      disc: false,
    };

    const elList = document.getElementById('ordersList');
    const elStageStrip = document.getElementById('stageStrip');
    const elSearch = document.getElementById('searchInput');
    const elSearchClear = document.getElementById('searchClear');
    const elFiltersToggle = document.getElementById('filtersToggle');
    const elFiltersPanel = document.getElementById('filtersPanel');
    const elFiltersBadge = document.getElementById('filtersBadge');
    const elResetBtn = document.getElementById('resetFiltersBtn');
    const elFltCountry = document.getElementById('fltCountry');
    const elDialog = document.getElementById('orderDialog');
    const elDialogTitle = document.getElementById('dialogTitle');
    const elDialogSub = document.getElementById('dialogSub');
    const elDialogBody = document.getElementById('dialogBody');
    const elToast = document.getElementById('toast');

    let toastTimer;
    function showToast(msg) {
      elToast.textContent = msg;
      elToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => elToast.classList.remove('show'), 2400);
    }

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function apiHeaders(extra) {
      const h = { ...(extra || {}) };
      if (tgApp && tgApp.initData) h['X-Telegram-Init-Data'] = tgApp.initData;
      return h;
    }

    function fmtShortDate(unixSec) {
      if (!unixSec) return '';
      return new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
      }).format(new Date(unixSec * 1000));
    }

    function fmtBytes(b) {
      if (!b) return '';
      if (b < 1024) return b + ' Б';
      if (b < 1024 * 1024) return Math.round(b / 1024) + ' КБ';
      return (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
    }

    // Классификация уровня сложности и ценовой категории для цветов и фильтров
    function getLevelKey(o) {
      const lvl = String(o.estimate && o.estimate.level || '').toLowerCase();
      if (!lvl) return 'none';
      if (lvl.includes('прост') || lvl.includes('базов')) return 'simple';
      if (lvl.includes('средн')) return 'medium';
      if (lvl.includes('сложн') || lvl.includes('высок')) return 'complex';
      return 'medium';
    }

    function getPriceTier(o) {
      const raw = String(o.estimate && o.estimate.total || '');
      if (!raw) return 'none';
      const digits = Number(raw.replace(/[^\d]/g, ''));
      if (!digits) return 'mid';
      const isUsd = raw.includes('$');
      const kzt = isUsd ? digits * 500 : digits;
      if (kzt < 1000000) return 'low';
      if (kzt < 2500000) return 'mid';
      return 'high';
    }

    function getLangKey(o) {
      const l = String(o.client && o.client.language || '').toLowerCase();
      if (l.startsWith('рус')) return 'ru';
      if (l.startsWith('каз')) return 'kk';
      if (l.startsWith('анг')) return 'en';
      return '';
    }

    function classifyTag(tag) {
      if (STATUS_BY_TAG[tag]) return { st: STATUS_BY_TAG[tag] };
      if (/простой|базовый/.test(tag)) return { kind: 'lvl-simple' };
      if (/средний/.test(tag)) return { kind: 'lvl-medium' };
      if (/сложный|высокий/.test(tag)) return { kind: 'lvl-complex' };
      if (tag === '#визитка') return { kind: 'card' };
      if (tag === '#скидка') return { kind: 'disc' };
      if (tag === '#стз') return { kind: 'tz' };
      if (tag === '#кп') return { kind: 'kp' };
      if (/^#[a-z]{2}$/.test(tag)) return { kind: 'geo' };
      return {};
    }

    function matchesTab(o, tab) {
      if (tab === 'all') return true;
      if (tab === 'new') return o.status === 'new' || o.status === 'estimate';
      if (tab === 'active') return !['new', 'estimate', 'done'].includes(o.status);
      if (tab === 'done') return o.status === 'done';
      return true;
    }

    function matchesOptionFilters(o) {
      if (filters.level !== 'all' && getLevelKey(o) !== filters.level) return false;
      if (filters.price !== 'all' && getPriceTier(o) !== filters.price) return false;
      if (filters.lang !== 'all' && getLangKey(o) !== filters.lang) return false;
      if (filters.country !== 'all' && String(o.country || '').toUpperCase() !== filters.country) return false;
      if (filters.tz && !(o.files || []).some((f) => f.field === 'attachment')) return false;
      if (filters.kp && !(o.files || []).some((f) => f.field === 'kp_attachment')) return false;
      if (filters.card && !(o.estimate && o.estimate.cardCode)) return false;
      if (filters.disc && !(o.estimate && o.estimate.hasDiscount)) return false;
      return true;
    }

    function countActiveOptionFilters() {
      let n = 0;
      if (filters.level !== 'all') n++;
      if (filters.price !== 'all') n++;
      if (filters.lang !== 'all') n++;
      if (filters.country !== 'all') n++;
      if (filters.tz) n++;
      if (filters.kp) n++;
      if (filters.card) n++;
      if (filters.disc) n++;
      return n;
    }

    function getFiltered() {
      const q = searchQuery.trim().toLowerCase();
      return orders.filter((o) => {
        if (!matchesTab(o, activeTab)) return false;
        if (activeStage !== 'all' && o.status !== activeStage) return false;
        if (!matchesOptionFilters(o)) return false;
        if (!q) return true;
        const hay = [
          '#' + o.id, o.client.name, o.client.company, o.client.email, o.client.phone,
          o.client.message, o.client.estimate, o.country, ...(o.tags || []),
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }

    function populateCountryFilter() {
      const cur = filters.country;
      const countries = [...new Set(orders.map((o) => String(o.country || '').toUpperCase()).filter(Boolean))].sort();
      elFltCountry.innerHTML = '<option value="all">Все страны</option>' +
        countries.map((c) => '<option value="' + esc(c) + '"' + (c === cur ? ' selected' : '') + '>' + esc(c) + '</option>').join('');
    }

    function updateFiltersBadge() {
      const n = countActiveOptionFilters();
      elFiltersToggle.classList.toggle('has-filters', n > 0);
      elFiltersBadge.style.display = n > 0 ? 'inline' : 'none';
      elFiltersBadge.textContent = n > 0 ? '(' + n + ')' : '';
      elResetBtn.style.display = n > 0 || searchQuery ? 'inline' : 'none';
    }

    function renderSummary() {
      const total = orders.length;
      const newCnt = orders.filter((o) => matchesTab(o, 'new')).length;
      const activeCnt = orders.filter((o) => matchesTab(o, 'active')).length;
      const doneCnt = orders.filter((o) => matchesTab(o, 'done')).length;

      document.getElementById('cntAll').textContent = String(total);
      document.getElementById('cntNew').textContent = String(newCnt);
      document.getElementById('cntActive').textContent = String(activeCnt);
      document.getElementById('cntDone').textContent = String(doneCnt);

      document.getElementById('summaryTotal').textContent = String(total);
      const openCnt = total - doneCnt;
      document.getElementById('summaryMain').textContent =
        openCnt ? ('В работе ' + openCnt + ' из ' + total) : (total ? 'Все заявки завершены' : 'Пока нет заявок');
      document.getElementById('summarySub').textContent =
        'Новых: ' + newCnt + ' · Активных: ' + activeCnt + ' · Завершено: ' + doneCnt;
    }

    function renderStageStrip() {
      const tabOrders = orders.filter((o) => matchesTab(o, activeTab) && matchesOptionFilters(o));
      const counts = { all: tabOrders.length };
      for (const s of STATUSES) counts[s.id] = 0;
      for (const o of tabOrders) counts[o.status] = (counts[o.status] || 0) + 1;

      const visibleStages = STATUSES.filter((s) => matchesTab({ status: s.id }, activeTab));
      if (visibleStages.length <= 1) {
        elStageStrip.innerHTML = '';
        elStageStrip.style.display = 'none';
        return;
      }
      elStageStrip.style.display = 'flex';

      const allChip =
        '<button type="button" class="chip" data-stage="all" aria-pressed="' + (activeStage === 'all' ? 'true' : 'false') + '">' +
          'Все этапы <span class="cnt">' + counts.all + '</span>' +
        '</button>';

      elStageStrip.innerHTML = allChip + visibleStages
        .map((s) =>
          '<button type="button" class="chip" data-stage="' + esc(s.id) + '" data-st="' + esc(s.id) + '" aria-pressed="' + (activeStage === s.id ? 'true' : 'false') + '">' +
            '<span class="dot"></span>' + esc(s.label) + '<span class="cnt">' + (counts[s.id] || 0) + '</span>' +
          '</button>'
        )
        .join('');

      elStageStrip.querySelectorAll('.chip').forEach((c) => {
        c.addEventListener('click', () => {
          activeStage = c.dataset.stage;
          tgApp?.HapticFeedback?.impactOccurred('light');
          renderStageStrip();
          renderCards();
        });
      });
    }

    function renderFilesPills(o) {
      if (!o.files || !o.files.length) return '';
      const clipSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>';
      return o.files
        .map((f) => {
          const text = (f.name || f.caption || 'Файл') + (f.size ? ' · ' + fmtBytes(f.size) : '');
          if (o.telegram_url) {
            return '<a class="file-pill" href="' + esc(o.telegram_url) + '" target="_blank" rel="noopener" data-stop="1">' +
              clipSvg + '<span>' + esc(text) + '</span></a>';
          }
          return '<span class="file-pill">' + clipSvg + '<span>' + esc(text) + '</span></span>';
        })
        .join('');
    }

    function renderCards() {
      updateFiltersBadge();
      const list = getFiltered();
      const tabTitles = { all: 'Все заявки', new: 'Новые и на оценке', active: 'В работе', done: 'Завершённые' };
      document.getElementById('listHeading').textContent = searchQuery.trim()
        ? 'Поиск: ' + searchQuery.trim()
        : tabTitles[activeTab];
      document.getElementById('listCount').textContent = String(list.length);

      if (viewMode === 'kanban') {
        renderKanban(list);
        return;
      }

      if (!list.length) {
        elList.innerHTML = '<div class="empty-state">Заявок по выбранным параметрам нет.</div>';
        return;
      }

      const chevSvg = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
      const leftSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
      const rightSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
      const checkSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

      elList.innerHTML = list
        .map((o) => {
          const idx = Math.max(0, STATUSES.findIndex((s) => s.id === o.status));
          const st = STATUSES[idx];
          const prevSt = idx > 0 ? STATUSES[idx - 1] : null;
          const nextSt = idx < STATUSES.length - 1 ? STATUSES[idx + 1] : null;
          const priceTier = getPriceTier(o);
          const metaParts = ['№ ' + o.id, fmtShortDate(o.created_at), o.country].filter(Boolean);

          const sumHtml = o.estimate.total
            ? '<span class="card-sum" data-price="' + priceTier + '">' + esc(o.estimate.total) + '</span>'
            : '<span class="card-sum" data-price="none">без расчёта</span>';

          const filesHtml = renderFilesPills(o);
          const tagsHtml = (o.tags || [])
            .map((t) => {
              const c = classifyTag(t);
              const attrs = (c.st ? ' data-st="' + esc(c.st) + '"' : '') + (c.kind ? ' data-kind="' + esc(c.kind) + '"' : '');
              return '<button type="button" class="tag-pill"' + attrs + ' data-tag="' + esc(t) + '" data-stop="1">' + esc(t) + '</button>';
            })
            .join('');

          const prevBtn = prevSt
            ? '<button type="button" class="step-btn" data-st="' + esc(prevSt.id) + '" data-move="' + o.id + '" data-to="' + esc(prevSt.id) + '" data-stop="1">' + leftSvg + esc(prevSt.label) + '</button>'
            : '<span></span>';
          const nextBtn = nextSt
            ? '<button type="button" class="step-btn is-next" data-st="' + esc(nextSt.id) + '" data-move="' + o.id + '" data-to="' + esc(nextSt.id) + '" data-stop="1">' + esc(nextSt.label) + rightSvg + '</button>'
            : '<span class="done-pill">' + checkSvg + 'Завершено</span>';

          const swipeStyle =
            (nextSt ? '--next-c:var(--st-' + nextSt.id + ');' : '') +
            (prevSt ? '--prev-c:var(--st-' + prevSt.id + ');' : '');

          return '<div class="swipe-shell" style="' + swipeStyle + '" data-order-id="' + o.id + '"' +
            (prevSt ? ' data-prev="' + esc(prevSt.id) + '"' : '') +
            (nextSt ? ' data-next="' + esc(nextSt.id) + '"' : '') + '>' +
            '<div class="swipe-bg" aria-hidden="true">' +
              '<span class="swipe-side is-next">' + (nextSt ? esc(nextSt.label) + ' →' : '') + '</span>' +
              '<span class="swipe-side is-prev">' + (prevSt ? '← ' + esc(prevSt.label) : '') + '</span>' +
            '</div>' +
            '<article class="order-card" data-open="' + o.id + '" data-st="' + esc(st.id) + '" tabindex="0" role="button">' +
              '<div class="card-top">' +
                '<span class="card-eyebrow">' + esc(metaParts.join(' · ')) + '</span>' +
                '<div class="card-right-top">' +
                  '<span class="badge" data-st="' + esc(st.id) + '">' + esc(st.label) + '</span>' +
                  chevSvg +
                '</div>' +
              '</div>' +
              '<div class="card-main">' +
                '<div>' +
                  '<div class="card-client">' + esc(o.client.name) + '</div>' +
                  (o.client.company ? '<div class="card-company">' + esc(o.client.company) + '</div>' : '') +
                '</div>' +
                sumHtml +
              '</div>' +
              '<div class="card-task">' + esc(o.client.message) + '</div>' +
              ((filesHtml || tagsHtml) ? '<div class="card-tags">' + filesHtml + tagsHtml + '</div>' : '') +
              '<div class="card-actions">' + prevBtn + nextBtn + '</div>' +
            '</article>' +
          '</div>';
        })
        .join('');

      requestAnimationFrame(markSelected);
      elList.querySelectorAll('.order-card').forEach((card) => {
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('[data-stop]') || card.dataset.justSwiped === '1') return;
          openOrderModal(Number(card.dataset.open));
        });
        card.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            openOrderModal(Number(card.dataset.open));
          }
        });
        wireSwipe(card.parentElement, card);
      });

      elList.querySelectorAll('[data-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateStatus(Number(btn.dataset.move), btn.dataset.to, btn);
        });
      });

      elList.querySelectorAll('[data-tag]').forEach((btn) => {
        btn.addEventListener('click', () => {
          searchQuery = btn.dataset.tag;
          elSearch.value = searchQuery;
          elSearchClear.classList.add('is-show');
          renderCards();
        });
      });
    }

    /* ---------- Канбан ---------- */
    let viewMode = localStorage.getItem('ttx:admin-view') === 'kanban' ? 'kanban' : 'list';
    let dragId = null;

    function setView(mode) {
      viewMode = mode;
      try { localStorage.setItem('ttx:admin-view', mode); } catch (e) {}
      document.body.classList.toggle('view-kanban', mode === 'kanban');
      document.querySelectorAll('.view-toggle [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));
      if (mode === 'kanban') activeStage = 'all';
      renderStageStrip();
      renderCards();
    }

    function sumTotals(list) {
      let sum = 0;
      for (const o of list) {
        const n = Number(String(o.estimate.total || '').replace(/[^0-9]/g, ''));
        if (n) sum += n;
      }
      return sum ? new Intl.NumberFormat('ru-RU').format(sum) + ' ₸' : '';
    }

    function renderKanban(list) {
      const cols = STATUSES.filter((s) => matchesTab({ status: s.id }, activeTab));
      const leftSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>';
      const rightSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
      const canDrag = !window.matchMedia('(pointer: coarse)').matches;

      elList.innerHTML = '<div class="kanban">' + cols.map((st) => {
        const items = list.filter((o) => o.status === st.id);
        const idx = STATUSES.findIndex((s) => s.id === st.id);
        const sum = sumTotals(items);
        const cards = items.map((o) => {
          const priceTier = getPriceTier(o);
          const prev = STATUSES[idx - 1], next = STATUSES[idx + 1];
          return '<article class="kb-card" data-open="' + o.id + '" data-st="' + esc(st.id) + '" tabindex="0" role="button"' + (canDrag ? ' draggable="true"' : '') + '>' +
            '<span class="card-eyebrow">' + esc(['№ ' + o.id, fmtShortDate(o.created_at)].join(' · ')) + '</span>' +
            '<div class="kb-name">' + esc(o.client.name) + '</div>' +
            (o.client.company ? '<div class="kb-company">' + esc(o.client.company) + '</div>' : '') +
            '<div class="kb-task">' + esc(o.client.message) + '</div>' +
            '<div class="kb-foot">' +
              (o.estimate.total ? '<span class="card-sum" data-price="' + priceTier + '">' + esc(o.estimate.total) + '</span>' : '<span class="card-sum" data-price="none">без расчёта</span>') +
              '<span class="kb-arrows">' +
                '<button type="button" class="kb-arrow" data-stop="1"' + (prev ? ' data-move="' + o.id + '" data-to="' + prev.id + '" title="← ' + esc(prev.label) + '" aria-label="Вернуть в «' + esc(prev.label) + '»"' : ' disabled aria-hidden="true"') + '>' + leftSvg + '</button>' +
                '<button type="button" class="kb-arrow" data-stop="1"' + (next ? ' data-move="' + o.id + '" data-to="' + next.id + '" title="' + esc(next.label) + ' →" aria-label="Перевести в «' + esc(next.label) + '»"' : ' disabled aria-hidden="true"') + '>' + rightSvg + '</button>' +
              '</span>' +
            '</div>' +
          '</article>';
        }).join('');
        return '<section class="kb-col" data-st="' + esc(st.id) + '" data-col="' + esc(st.id) + '" aria-label="' + esc(st.label) + '">' +
          '<div class="kb-head"><span class="dot"></span><span class="kb-title">' + esc(st.label) + '</span>' +
            (sum ? '<span class="kb-sum">' + sum + '</span>' : '') +
            '<span class="kb-count">' + items.length + '</span></div>' +
          '<div class="kb-body">' + (cards || '<div class="kb-empty">' + (canDrag ? 'Перетащите сюда заявку' : 'Пусто') + '</div>') + '</div>' +
        '</section>';
      }).join('') + '</div>';

      requestAnimationFrame(markSelected);
      elList.querySelectorAll('.kb-card').forEach((card) => {
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('[data-stop]')) return;
          openOrderModal(Number(card.dataset.open));
        });
        card.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openOrderModal(Number(card.dataset.open)); }
        });
        card.addEventListener('dragstart', (ev) => {
          dragId = Number(card.dataset.open);
          card.classList.add('is-dragging');
          ev.dataTransfer.effectAllowed = 'move';
          ev.dataTransfer.setData('text/plain', String(dragId));
        });
        card.addEventListener('dragend', () => {
          card.classList.remove('is-dragging');
          elList.querySelectorAll('.kb-col.is-over').forEach((c) => c.classList.remove('is-over'));
          dragId = null;
        });
      });
      elList.querySelectorAll('.kb-col').forEach((col) => {
        col.addEventListener('dragover', (ev) => {
          if (dragId == null) return;
          ev.preventDefault();
          ev.dataTransfer.dropEffect = 'move';
          col.classList.add('is-over');
        });
        col.addEventListener('dragleave', (ev) => {
          if (!col.contains(ev.relatedTarget)) col.classList.remove('is-over');
        });
        col.addEventListener('drop', (ev) => {
          ev.preventDefault();
          col.classList.remove('is-over');
          const id = dragId != null ? dragId : Number(ev.dataTransfer.getData('text/plain'));
          if (id) moveOrder(id, col.dataset.col);
        });
      });
      elList.querySelectorAll('[data-move]').forEach((btn) => {
        btn.addEventListener('click', () => moveOrder(Number(btn.dataset.move), btn.dataset.to));
      });
    }

    // Сразу переносим карточку, затем сохраняем; при ошибке возвращаем на место
    async function moveOrder(orderId, toStatus) {
      const o = orders.find((x) => x.id === orderId);
      if (!o || o.status === toStatus) return;
      const prevStatus = o.status;
      o.status = toStatus;
      renderSummary();
      renderCards();
      const ok = await updateStatus(orderId, toStatus);
      if (!ok) {
        const cur = orders.find((x) => x.id === orderId);
        if (cur) cur.status = prevStatus;
        renderSummary();
        renderCards();
      }
    }

    document.querySelectorAll('.view-toggle [data-view]').forEach((b) => {
      b.addEventListener('click', () => {
        tgApp?.HapticFeedback?.impactOccurred('light');
        setView(b.dataset.view);
      });
    });

    // Свайп влево / вправо на мобильных для перевода статуса
    function wireSwipe(shell, card) {
      const nextId = shell.dataset.next;
      const prevId = shell.dataset.prev;
      const orderId = Number(shell.dataset.orderId);
      if (!nextId && !prevId) return;

      let startX = 0, startY = 0, dx = 0, lockedAxis = null, hapticFired = false;
      const THRESHOLD = 68;

      card.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        dx = 0;
        lockedAxis = null;
        hapticFired = false;
      }, { passive: true });

      card.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1) return;
        const curX = e.touches[0].clientX - startX;
        const curY = e.touches[0].clientY - startY;
        if (!lockedAxis) {
          if (Math.abs(curX) > 10 && Math.abs(curX) > Math.abs(curY) + 6) lockedAxis = 'x';
          else if (Math.abs(curY) > 10) lockedAxis = 'y';
          else return;
        }
        if (lockedAxis !== 'x') return;

        // Ограничиваем, если нет следующего или предыдущего статуса
        if (curX > 0 && !nextId) dx = Math.min(curX * 0.2, 20);
        else if (curX < 0 && !prevId) dx = Math.max(curX * 0.2, -20);
        else dx = Math.max(-120, Math.min(120, curX));

        card.classList.add('is-dragging');
        card.style.transform = 'translateX(' + dx + 'px)';
        shell.classList.toggle('swiping-right', dx > 18 && Boolean(nextId));
        shell.classList.toggle('swiping-left', dx < -18 && Boolean(prevId));

        if (!hapticFired && Math.abs(dx) >= THRESHOLD && ((dx > 0 && nextId) || (dx < 0 && prevId))) {
          hapticFired = true;
          tgApp?.HapticFeedback?.impactOccurred('medium');
        }
      }, { passive: true });

      const finish = () => {
        if (lockedAxis !== 'x') return;
        card.classList.remove('is-dragging');
        card.style.transform = '';
        shell.classList.remove('swiping-right', 'swiping-left');
        if (Math.abs(dx) > 14) {
          card.dataset.justSwiped = '1';
          setTimeout(() => { card.dataset.justSwiped = '0'; }, 250);
        }
        if (dx >= THRESHOLD && nextId) {
          updateStatus(orderId, nextId);
        } else if (dx <= -THRESHOLD && prevId) {
          updateStatus(orderId, prevId);
        }
        lockedAxis = null;
        dx = 0;
      };
      card.addEventListener('touchend', finish, { passive: true });
      card.addEventListener('touchcancel', finish, { passive: true });
    }

    function openOrderModal(orderId) {
      const o = orders.find((x) => x.id === orderId);
      if (!o) return;
      activeOrderId = orderId;

      const idx = Math.max(0, STATUSES.findIndex((s) => s.id === o.status));
      const prevSt = idx > 0 ? STATUSES[idx - 1] : null;
      const nextSt = idx < STATUSES.length - 1 ? STATUSES[idx + 1] : null;
      const priceTier = getPriceTier(o);

      elDialogTitle.textContent = o.client.name;
      elDialogSub.textContent = 'Заявка № ' + o.id + ' · ' + fmtShortDate(o.created_at) + (o.country ? ' · ' + o.country : '');

      const opts = STATUSES.map((s) =>
        '<option value="' + esc(s.id) + '"' + (s.id === o.status ? ' selected' : '') + '>' + esc(s.label) + '</option>'
      ).join('');

      const clientRows = [
        o.client.company ? ['Компания', esc(o.client.company)] : null,
        ['Email', '<a href="mailto:' + esc(o.client.email) + '">' + esc(o.client.email) + '</a>'],
        o.client.phone ? ['Контакт', esc(o.client.phone)] : null,
        o.client.language ? ['Язык сайта', esc(o.client.language)] : null,
        o.estimate.cardCode ? ['Визитка', esc(o.estimate.cardCode)] : null,
      ].filter(Boolean).concat((o.attribution || []).map(([k, v]) => [k, esc(v)]));

      const estRows = (o.estimate.rows || [])
        .map(([k, v]) => '<div class="info-row"><span class="info-k">' + esc(k) + '</span><span class="info-v">' + esc(v) + '</span></div>')
        .join('');

      const filesHtml = renderFilesPills(o);
      const histHtml = (o.history || [])
        .map((h) => {
          const hs = STATUS_MAP[h.status] || { id: h.status, label: h.status };
          return '<li><span class="badge" data-st="' + esc(hs.id) + '">' + esc(hs.label) + '</span><span>' + fmtShortDate(h.at) + (h.by ? ' · ' + esc(h.by) : '') + '</span></li>';
        })
        .join('');

      elDialogBody.innerHTML =
        '<div>' +
          '<div class="dlg-block-title">Статус (' + (idx + 1) + ' из ' + STATUSES.length + ')</div>' +
          '<div class="status-controls">' +
            '<select class="select-input" id="dlgStatusSelect" aria-label="Статус заявки">' + opts + '</select>' +
            (prevSt ? '<button type="button" class="btn" id="dlgPrevBtn">← ' + esc(prevSt.label) + '</button>' : '') +
            (nextSt ? '<button type="button" class="btn btn-ink" id="dlgNextBtn">' + esc(nextSt.label) + ' →</button>' : '') +
            (o.telegram_url ? '<a class="btn" href="' + esc(o.telegram_url) + '" target="_blank" rel="noopener">В Telegram</a>' : '') +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div class="dlg-block-title">Клиент</div>' +
          '<div class="info-card">' +
            clientRows.map(([k, v]) => '<div class="info-row"><span class="info-k">' + esc(k) + '</span><span class="info-v">' + v + '</span></div>').join('') +
          '</div>' +
        '</div>' +
        (o.estimate.total
          ? '<div>' +
              '<div class="dlg-block-title">Предварительный расчёт</div>' +
              '<div class="info-card">' +
                '<div class="info-row"><span class="info-k">Итого</span><span class="info-v"><span class="card-sum" data-price="' + priceTier + '">' + esc(o.estimate.total) + '</span></span></div>' +
                estRows +
              '</div>' +
            '</div>'
          : '') +
        '<div>' +
          '<div class="dlg-block-title">Задача</div>' +
          '<div class="task-text">' + esc(o.client.message) + '</div>' +
        '</div>' +
        (filesHtml
          ? '<div>' +
              '<div class="dlg-block-title">Вложения (открываются в Telegram)</div>' +
              '<div style="display:flex;flex-wrap:wrap;gap:6px">' + filesHtml + '</div>' +
            '</div>'
          : '') +
        '<div>' +
          '<div class="dlg-block-title">История</div>' +
          '<ul class="hist-list">' + histHtml + '</ul>' +
        '</div>' +
        '<div class="danger-zone">' +
          '<button type="button" class="btn btn-danger" id="dlgDeleteBtn">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>' +
            'Удалить заявку</button>' +
        '</div>';
      elDialogBody.querySelector('#dlgDeleteBtn').addEventListener('click', () => confirmDelete(o));

      elDialogBody.querySelector('#dlgStatusSelect')?.addEventListener('change', (ev) => updateStatus(o.id, ev.target.value, ev.target));
      elDialogBody.querySelector('#dlgPrevBtn')?.addEventListener('click', (ev) => { if (prevSt) updateStatus(o.id, prevSt.id, ev.currentTarget); });
      elDialogBody.querySelector('#dlgNextBtn')?.addEventListener('click', (ev) => { if (nextSt) updateStatus(o.id, nextSt.id, ev.currentTarget); });

      markSelected();
      if (isDesktop()) {
        // На десктопе карточка открывается панелью справа, список остаётся рабочим
        if (elDialog.open && !elDialog.classList.contains('is-docked')) elDialog.close();
        elDialog.classList.add('is-docked');
        elDialog.setAttribute('closedby', 'closerequest');
        document.body.classList.add('has-detail');
        if (!elDialog.open) elDialog.show();
        elDialogBody.scrollTop = 0;
        return;
      }
      elDialog.classList.remove('is-docked');
      elDialog.setAttribute('closedby', 'any');
      if (!elDialog.open) {
        elDialog.showModal();
        tgApp?.BackButton?.show();
        tgApp?.HapticFeedback?.impactOccurred('light');
      }
    }

    const desktopMq = window.matchMedia('(min-width: 1100px)');
    function isDesktop() { return desktopMq.matches; }
    desktopMq.addEventListener('change', () => { if (elDialog.open) elDialog.close(); });

    function markSelected() {
      elList.querySelectorAll('.order-card, .kb-card').forEach((c) => {
        c.classList.toggle('is-selected', Number(c.dataset.open) === activeOrderId && elDialog.classList.contains('is-docked'));
      });
    }

    /* ---------- Удаление заявки ---------- */
    const elConfirm = document.getElementById('confirmDialog');
    function confirmDelete(o) {
      document.getElementById('confirmTitle').textContent = 'Удалить заявку № ' + o.id + '?';
      document.getElementById('confirmText').textContent =
        'Заявка от «' + (o.client.name || 'клиента') + '» пропадёт из админки и базы. Отменить это нельзя.';
      const tgBox = document.getElementById('confirmTg');
      tgBox.checked = false;
      tgBox.closest('label').style.display = o.telegram_url || o.message_id ? '' : 'none';
      elConfirm.returnValue = '';
      elConfirm.showModal();
      tgApp?.HapticFeedback?.notificationOccurred?.('warning');
      elConfirm.addEventListener('close', function onClose() {
        elConfirm.removeEventListener('close', onClose);
        if (elConfirm.returnValue === 'delete') deleteOrder(o.id, tgBox.checked);
      });
    }

    async function deleteOrder(orderId, withTelegram) {
      try {
        const res = await fetch('/admin/api/orders/' + orderId, {
          method: 'DELETE',
          headers: apiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ telegram: Boolean(withTelegram) }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);
        orders = orders.filter((x) => x.id !== orderId);
        if (elDialog.open && activeOrderId === orderId) elDialog.close();
        populateCountryFilter();
        renderSummary();
        renderStageStrip();
        renderCards();
        tgApp?.HapticFeedback?.notificationOccurred?.('success');
        showToast(
          withTelegram && !data.telegram_deleted
            ? 'Заявка удалена, сообщение в Telegram удалить не удалось'
            : 'Заявка № ' + orderId + ' удалена'
        );
      } catch (err) {
        showToast('Не удалось удалить: ' + err.message);
      }
    }

    async function updateStatus(orderId, newStatus, ctrl) {
      if (ctrl) ctrl.disabled = true;
      try {
        const res = await fetch('/admin/api/orders/' + orderId + '/status', {
          method: 'POST',
          headers: apiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ status: newStatus }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);

        const idx = orders.findIndex((x) => x.id === orderId);
        if (idx !== -1 && data.order) orders[idx] = data.order;
        renderSummary();
        renderStageStrip();
        renderCards();
        if (elDialog.open && activeOrderId === orderId) openOrderModal(orderId);

        const st = STATUS_MAP[newStatus];
        tgApp?.HapticFeedback?.notificationOccurred('success');
        showToast('Статус: ' + (st ? st.label : newStatus) + (data.telegram_synced === false ? ' (Telegram не обновлён)' : ''));
        return true;
      } catch (err) {
        tgApp?.HapticFeedback?.notificationOccurred('error');
        showToast('Ошибка: ' + err.message);
        return false;
      } finally {
        if (ctrl) ctrl.disabled = false;
      }
    }

    async function loadOrders() {
      try {
        const res = await fetch('/admin/api/orders', { cache: 'no-store', headers: apiHeaders() });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);
        orders = data.orders || [];
        populateCountryFilter();
        renderSummary();
        renderStageStrip();
        renderCards();
      } catch (err) {
        elList.innerHTML = '<div class="empty-state">Не удалось загрузить заявки: ' + esc(err.message) + '</div>';
      }
    }

    // Tabs
    document.querySelectorAll('#bottomNav .nav-item[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (currentPage !== 'orders') setPage('orders');
        activeTab = btn.dataset.tab;
        activeStage = 'all';
        document.querySelectorAll('#bottomNav .nav-item').forEach((b) => b.removeAttribute('aria-current'));
        btn.setAttribute('aria-current', 'page');
        tgApp?.HapticFeedback?.impactOccurred('light');
        renderStageStrip();
        renderCards();
      });
    });

    // Search
    elSearch.addEventListener('input', () => {
      searchQuery = elSearch.value;
      elSearchClear.classList.toggle('is-show', Boolean(searchQuery));
      renderCards();
    });
    elSearchClear.addEventListener('click', () => {
      searchQuery = '';
      elSearch.value = '';
      elSearchClear.classList.remove('is-show');
      renderCards();
      elSearch.focus();
    });

    // Filters panel
    elFiltersToggle.addEventListener('click', () => {
      const open = elFiltersPanel.classList.toggle('is-open');
      elFiltersToggle.setAttribute('aria-expanded', String(open));
      tgApp?.HapticFeedback?.impactOccurred('light');
    });

    for (const [id, key] of [['fltLevel', 'level'], ['fltPrice', 'price'], ['fltLang', 'lang'], ['fltCountry', 'country']]) {
      document.getElementById(id).addEventListener('change', (ev) => {
        filters[key] = ev.target.value;
        renderStageStrip();
        renderCards();
      });
    }

    document.querySelectorAll('.flag-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const k = chip.dataset.flag;
        filters[k] = !filters[k];
        chip.setAttribute('aria-pressed', String(filters[k]));
        tgApp?.HapticFeedback?.impactOccurred('light');
        renderStageStrip();
        renderCards();
      });
    });

    elResetBtn.addEventListener('click', () => {
      filters.level = 'all'; filters.price = 'all'; filters.lang = 'all'; filters.country = 'all';
      filters.tz = false; filters.kp = false; filters.card = false; filters.disc = false;
      searchQuery = ''; elSearch.value = ''; elSearchClear.classList.remove('is-show');
      for (const id of ['fltLevel', 'fltPrice', 'fltLang', 'fltCountry']) document.getElementById(id).value = 'all';
      document.querySelectorAll('.flag-chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
      renderStageStrip();
      renderCards();
    });

    // 3-позиционная тема: system -> light -> dark
    const THEME_ORDER = ['system', 'light', 'dark'];
    const THEME_META = {
      system: {
        label: 'Системная',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
      },
      light: {
        label: 'Светлая',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>',
      },
      dark: {
        label: 'Тёмная',
        svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
      },
    };
    const elThemeBtn = document.getElementById('themeToggle');
    const osLightMedia = window.matchMedia('(prefers-color-scheme: light)');

    function getThemePref() {
      try {
        const s = localStorage.getItem('ttx:admin-theme');
        if (s === 'light' || s === 'dark') return s;
      } catch {}
      return 'system';
    }

    function applyTheme(pref) {
      const resolved = pref === 'system'
        ? (tgApp && tgApp.colorScheme ? tgApp.colorScheme : (osLightMedia.matches ? 'light' : 'dark'))
        : pref;
      document.documentElement.setAttribute('data-theme', resolved);
      const meta = THEME_META[pref] || THEME_META.system;
      elThemeBtn.innerHTML = meta.svg;
      elThemeBtn.title = 'Тема: ' + meta.label;
      elThemeBtn.setAttribute('aria-label', 'Тема: ' + meta.label);
      const sideLabel = document.getElementById('sideThemeLabel');
      if (sideLabel) sideLabel.textContent = 'Тема: ' + meta.label.toLowerCase();
      const sheetLabel = document.getElementById('sheetThemeLabel');
      if (sheetLabel) sheetLabel.textContent = 'Тема: ' + meta.label.toLowerCase();
    }

    applyTheme(getThemePref());
    osLightMedia.addEventListener?.('change', () => { if (getThemePref() === 'system') applyTheme('system'); });
    tgApp?.onEvent?.('themeChanged', () => { if (getThemePref() === 'system') applyTheme('system'); });

    elThemeBtn.addEventListener('click', () => {
      const cur = getThemePref();
      const next = THEME_ORDER[(THEME_ORDER.indexOf(cur) + 1) % THEME_ORDER.length];
      try {
        if (next === 'system') localStorage.removeItem('ttx:admin-theme');
        else localStorage.setItem('ttx:admin-theme', next);
      } catch {}
      applyTheme(next);
      tgApp?.HapticFeedback?.impactOccurred('light');
      showToast('Тема: ' + THEME_META[next].label.toLowerCase());
    });

    /* ---------- Раздел «Аналитика» ---------- */
    const elServices = document.getElementById('servicesDialog');
    const elAnPage = document.getElementById('analyticsPage');
    const elAnBody = document.getElementById('anBody');
    let anDays = 30;
    let currentPage = 'orders';

    function fmtNum(n) {
      return new Intl.NumberFormat('ru-RU').format(Math.round(Number(n) || 0));
    }
    function fmtDuration(sec) {
      const s = Math.round(Number(sec) || 0);
      const m = Math.floor(s / 60);
      return m + ':' + String(s % 60).padStart(2, '0');
    }
    function fmtPct(x) {
      return (Number(x) || 0).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + '%';
    }
    function barsHtml(rows) {
      const max = Math.max(1, ...rows.map((r) => r[1]));
      return rows
        .map(([name, n]) =>
          '<div class="bar-row"><span class="name">' + esc(name || '—') + '</span><b>' + fmtNum(n) + '</b>' +
          '<span class="bar"><i style="width:' + Math.max(3, Math.round((n / max) * 100)) + '%"></i></span></div>'
        )
        .join('');
    }
    function kzToday() {
      return new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
    }
    function dayRange(days) {
      const out = [];
      const end = new Date(kzToday() + 'T00:00:00Z').getTime();
      for (let i = days - 1; i >= 0; i--) out.push(new Date(end - i * 86400000).toISOString().slice(0, 10));
      return out;
    }
    function fmtDay(d) {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'));
    }

    // График: визиты линией (если подключена Метрика) и заявки столбиками по дням
    const CH_W = 600, CH_H = 200, CH_P = 6;
    function chartHtml(series, hasVisits) {
      const n = series.length;
      const maxV = Math.max(1, ...series.map((x) => x.visits || 0));
      const maxL = Math.max(1, ...series.map((x) => x.leads || 0));
      const step = (CH_W - CH_P * 2) / Math.max(1, n - 1);
      const x = (i) => CH_P + i * step;
      const yV = (v) => CH_H - CH_P - (v / maxV) * (CH_H - CH_P * 2 - 10);
      let grid = '';
      for (let g = 1; g <= 3; g++) grid += '<line class="grid-line" x1="0" x2="' + CH_W + '" y1="' + (CH_H * g / 4) + '" y2="' + (CH_H * g / 4) + '"/>';
      const bw = Math.max(2, Math.min(18, step * 0.55));
      const bars = series.map((d, i) => {
        if (!d.leads) return '';
        const h = (d.leads / maxL) * (hasVisits ? CH_H * 0.45 : CH_H - CH_P * 2 - 10);
        return '<rect class="lead-bar" x="' + (x(i) - bw / 2) + '" y="' + (CH_H - CH_P - h) + '" width="' + bw + '" height="' + h + '" rx="2"/>';
      }).join('');
      let line = '';
      if (hasVisits) {
        const pts = series.map((d, i) => x(i).toFixed(1) + ',' + yV(d.visits || 0).toFixed(1));
        line = '<path class="area" d="M' + x(0) + ',' + (CH_H - CH_P) + ' L' + pts.join(' L') + ' L' + x(n - 1) + ',' + (CH_H - CH_P) + ' Z"/>' +
          '<path class="line" d="M' + pts.join(' L') + '"/>';
      }
      const mid = series[Math.floor(n / 2)];
      return '<div class="chart" data-chart>' +
        '<svg viewBox="0 0 ' + CH_W + ' ' + CH_H + '" preserveAspectRatio="none" role="img" aria-label="Визиты и заявки по дням">' + grid + line + bars +
        '<line class="hover-line" x1="0" x2="0" y1="0" y2="' + CH_H + '" style="display:none"/></svg>' +
        '<div class="chart-tip"></div>' +
        '<div class="chart-axis"><span>' + fmtDay(series[0].date) + '</span><span>' + fmtDay(mid.date) + '</span><span>' + fmtDay(series[n - 1].date) + '</span></div>' +
      '</div>';
    }

    function wireChart(series, hasVisits) {
      const box = elAnBody.querySelector('[data-chart]');
      if (!box) return;
      const svg = box.querySelector('svg');
      const tip = box.querySelector('.chart-tip');
      const hl = box.querySelector('.hover-line');
      const n = series.length;
      const show = (clientX) => {
        const r = svg.getBoundingClientRect();
        const rel = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
        const i = Math.round(rel * (n - 1));
        const d = series[i];
        const px = CH_P + i * ((CH_W - CH_P * 2) / Math.max(1, n - 1));
        hl.setAttribute('x1', px); hl.setAttribute('x2', px); hl.style.display = '';
        tip.innerHTML = '<b>' + fmtDay(d.date) + '</b> · ' + (hasVisits ? fmtNum(d.visits) + ' визитов · ' : '') + d.leads + ' заявок';
        tip.style.left = Math.min(r.width - 80, Math.max(80, (px / CH_W) * r.width)) + 'px';
        tip.classList.add('show');
      };
      const hide = () => { tip.classList.remove('show'); hl.style.display = 'none'; };
      svg.addEventListener('pointermove', (e) => show(e.clientX));
      svg.addEventListener('pointerdown', (e) => show(e.clientX));
      svg.addEventListener('pointerleave', hide);
    }

    const DEVICE_COLORS = ['var(--ink)', 'var(--st-estimate)', 'var(--st-mvp)', 'var(--st-negotiate)', 'var(--pencil)'];

    function renderAnalytics(data) {
      const m = data.metrika || {};
      const l = data.leads || { total: 0, sources: [], campaigns: [], byDay: [] };
      const hasM = Boolean(m.ok);
      const t = m.totals || {};
      const leadsByDay = new Map(l.byDay || []);
      const visitsByDay = new Map((m.daily || []).map((r) => [r[0], r[1]]));
      const series = dayRange(data.days).map((d) => ({ date: d, visits: visitsByDay.get(d) || 0, leads: leadsByDay.get(d) || 0 }));
      const conv = hasM && t.visits ? (l.total / t.visits) * 100 : null;
      const dash = '—';
      const needM = 'Появится после подключения Метрики';

      let banner = '';
      if (!hasM) {
        banner = m.error === 'no_token'
          ? '<div class="an-banner"><div><b>Подключите Яндекс Метрику, чтобы видеть визиты, время на сайте, устройства и города</b>' +
            'Сейчас показаны заявки из базы.<ol>' +
            '<li>На oauth.yandex.ru создайте приложение с доступом «Яндекс.Метрика: получение статистики».</li>' +
            '<li>Получите токен: oauth.yandex.ru/authorize?response_type=token&amp;client_id=ID_приложения.</li>' +
            '<li>Cloudflare → воркер ttxdev → Settings → Variables and Secrets → секрет <code>METRIKA_TOKEN</code>.</li></ol></div></div>'
          : '<div class="an-banner"><div><b>Метрика не ответила' + (m.error === 'auth' ? ': токен не подходит или истёк' : '') + '</b>Показаны заявки из базы. Полные отчёты открываются кнопкой «Метрика» выше.</div></div>';
      }

      const kpi = (label, value, sub, cls) =>
        '<div class="an-kpi' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><b>' + value + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
      const kpis = '<div class="an-kpis">' +
        kpi('Визиты', hasM ? fmtNum(t.visits) : dash, hasM ? fmtNum(t.pageviews) + ' просмотров' : 'нужна Метрика', hasM ? '' : 'is-empty') +
        kpi('Посетители', hasM ? fmtNum(t.users) : dash, hasM ? 'уникальные' : 'нужна Метрика', hasM ? '' : 'is-empty') +
        kpi('Время на сайте', hasM ? fmtDuration(t.avgDuration) : dash, hasM ? 'мин:сек в среднем' : 'нужна Метрика', hasM ? '' : 'is-empty') +
        kpi('Отказы', hasM ? fmtPct(t.bounceRate) : dash, hasM ? 'визиты короче 15 с' : 'нужна Метрика', hasM ? '' : 'is-empty') +
        kpi('Заявки', fmtNum(l.total), 'за ' + data.days + ' дней', 'is-accent') +
        kpi('Конверсия', conv == null ? dash : fmtPct(conv), 'заявок на 100 визитов', conv == null ? 'is-empty' : 'is-accent') +
      '</div>';

      const chart = '<div class="an-card"><h2>' + (hasM ? 'Визиты и заявки по дням' : 'Заявки по дням') +
        '<span class="chart-legend">' + (hasM ? '<span><i style="background:var(--ink)"></i>визиты</span>' : '') +
        '<span><i style="background:var(--lead-c)"></i>заявки</span></span></h2>' +
        chartHtml(series, hasM) + '</div>';

      const sources = '<div class="an-card"><h2>Источники визитов <small>Метрика</small></h2>' +
        (hasM && m.sources && m.sources.length ? '<div class="an-bars">' + barsHtml(m.sources) + '</div>' : '<div class="an-empty">' + (hasM ? 'Нет данных за период' : needM) + '</div>') + '</div>';
      const leadSources = '<div class="an-card"><h2>Заявки по источникам <small>всего ' + l.total + '</small></h2>' +
        (l.total ? '<div class="an-bars">' + barsHtml(l.sources) + '</div>' : '<div class="an-empty">За этот период заявок нет</div>') + '</div>';

      // UTM: визиты из Метрики и заявки из базы по одинаковым source / medium / campaign
      const utm = new Map();
      for (const [src, med, camp, v] of (m.utm || [])) {
        utm.set([src || '', med || '', camp || ''].join('|'), { src, med, camp, visits: v, leads: 0 });
      }
      for (const [src, med, camp, n] of (l.campaigns || [])) {
        const k = [src || '', med || '', camp || ''].join('|');
        const row = utm.get(k) || { src, med, camp, visits: null, leads: 0 };
        row.leads += n;
        utm.set(k, row);
      }
      const utmRows = [...utm.values()].sort((a, b) => (b.leads - a.leads) || ((b.visits || 0) - (a.visits || 0)));
      const utmTable = '<div class="an-card"><h2>UTM-кампании <small>визиты, заявки, конверсия</small></h2>' +
        (utmRows.length
          ? '<div class="an-scroll"><table class="an-table"><thead><tr><th>Источник / канал</th><th>Кампания</th><th class="num">Визиты</th><th class="num">Заявки</th><th class="num">Конв.</th></tr></thead><tbody>' +
            utmRows.map((r) => '<tr><td>' + esc(r.src || '—') + ' <span class="muted">/ ' + esc(r.med || '—') + '</span></td><td>' + esc(r.camp || '—') + '</td>' +
              '<td class="num">' + (r.visits == null ? '<span class="muted">—</span>' : fmtNum(r.visits)) + '</td><td class="num"><b>' + r.leads + '</b></td>' +
              '<td class="num">' + (r.visits ? fmtPct((r.leads / r.visits) * 100) : '<span class="muted">—</span>') + '</td></tr>').join('') +
            '</tbody></table></div>'
          : '<div class="an-empty">Пока нет визитов и заявок с UTM-метками. Добавляйте к ссылкам ?utm_source=…&amp;utm_medium=…&amp;utm_campaign=…</div>') +
        '</div>';

      let devices;
      if (hasM && m.devices && m.devices.length) {
        const total = m.devices.reduce((a, r) => a + r[1], 0) || 1;
        devices = '<div class="seg">' + m.devices.map((r, i) => '<i style="width:' + (r[1] / total) * 100 + '%;background:' + DEVICE_COLORS[i % 5] + '"></i>').join('') + '</div>' +
          '<div class="seg-legend">' + m.devices.map((r, i) => '<div><span class="sw" style="background:' + DEVICE_COLORS[i % 5] + '"></span>' + esc(r[0] || '—') + '<b>' + fmtNum(r[1]) + '</b><small>' + fmtPct((r[1] / total) * 100) + '</small></div>').join('') + '</div>';
      } else {
        devices = '<div class="an-empty">' + (hasM ? 'Нет данных за период' : needM) + '</div>';
      }
      const geo = hasM && m.geo && m.geo.length ? '<div class="an-bars">' + barsHtml(m.geo) + '</div>' : '<div class="an-empty">' + (hasM ? 'Нет данных за период' : needM) + '</div>';

      elAnBody.innerHTML = banner + kpis + chart +
        '<div class="an-grid">' + sources + leadSources + '</div>' +
        utmTable +
        '<div class="an-grid"><div class="an-card"><h2>Устройства</h2>' + devices + '</div><div class="an-card"><h2>Города</h2>' + geo + '</div></div>';
      wireChart(series, hasM);
    }

    async function loadAnalytics() {
      elAnBody.innerHTML = '<div class="empty-state">Загружаем аналитику…</div>';
      try {
        const res = await fetch('/admin/api/analytics?days=' + anDays, { cache: 'no-store', headers: apiHeaders() });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);
        renderAnalytics(data);
      } catch (e) {
        elAnBody.innerHTML = '<div class="empty-state">Не удалось загрузить аналитику: ' + esc(e.message) + '</div>';
      }
    }

    function setPage(page) {
      currentPage = page;
      const isAn = page === 'analytics';
      document.body.classList.toggle('page-analytics', isAn);
      elAnPage.hidden = !isAn;
      document.querySelector('.topbar .brand-title').textContent = isAn ? 'Аналитика' : 'Заявки';
      document.getElementById('sideStatsBtn').classList.toggle('is-active', isAn);
      document.getElementById('statsBtn').classList.toggle('is-active', isAn);
      document.querySelectorAll('#bottomNav .nav-item').forEach((b) => {
        const on = isAn ? b.dataset.page === 'analytics' : (!b.dataset.page && b.dataset.tab === activeTab);
        if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      });
      if (isAn) {
        if (elDialog.open) elDialog.close();
        loadAnalytics();
      }
      try { history.replaceState(null, '', isAn ? '#analytics' : location.pathname + location.search); } catch (e) {}
      window.scrollTo(0, 0);
    }

    elAnPage.querySelectorAll('[data-days]').forEach((b) => {
      b.addEventListener('click', () => {
        anDays = Number(b.dataset.days);
        elAnPage.querySelectorAll('[data-days]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        loadAnalytics();
      });
    });

    function openSheet(d) {
      tgApp?.HapticFeedback?.impactOccurred('light');
      d.showModal();
      tgApp?.BackButton?.show();
    }
    document.getElementById('statsBtn').addEventListener('click', () => setPage(currentPage === 'analytics' ? 'orders' : 'analytics'));
    document.getElementById('sideStatsBtn').addEventListener('click', () => setPage('analytics'));
    document.querySelector('#bottomNav [data-page="analytics"]').addEventListener('click', () => {
      tgApp?.HapticFeedback?.impactOccurred('light');
      setPage('analytics');
    });
    document.getElementById('sideThemeBtn').addEventListener('click', () => document.getElementById('themeToggle').click());
    document.getElementById('sheetThemeBtn').addEventListener('click', () => document.getElementById('themeToggle').click());

    // Если favicon сервиса не загрузился, показываем первую букву
    document.addEventListener('error', (ev) => {
      const img = ev.target;
      if (!(img instanceof HTMLImageElement) || !img.dataset.fallback) return;
      const span = document.createElement('span');
      span.className = 'logo-letter';
      span.textContent = img.dataset.fallback;
      img.replaceWith(span);
    }, true);
    document.querySelectorAll('img[data-fallback]').forEach((img) => {
      if (img.complete && !img.naturalWidth) img.dispatchEvent(new Event('error'));
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && elDialog.open && elDialog.classList.contains('is-docked') && !document.querySelector('dialog:modal')) elDialog.close();
    });
    document.getElementById('servicesBtn').addEventListener('click', () => openSheet(elServices));
    elServices.addEventListener('close', () => { if (!elDialog.open) tgApp?.BackButton?.hide(); });
    tgApp?.BackButton?.onClick(() => { if (elServices.open) elServices.close(); });

    // Внешние ссылки в Telegram Mini App открываем через openLink, иначе они не открываются.
    if (tgApp && typeof tgApp.openLink === 'function') {
      document.addEventListener('click', (ev) => {
        const a = ev.target.closest('a[data-ext]');
        if (!a || a.href.startsWith('https://t.me/')) return;
        ev.preventDefault();
        tgApp.openLink(a.href);
      });
    }

    document.getElementById('refreshBtn').addEventListener('click', () => {
      tgApp?.HapticFeedback?.impactOccurred('light');
      if (currentPage === 'analytics') loadAnalytics();
      loadOrders();
    });

    if (tgApp && typeof tgApp.openTelegramLink === 'function') {
      document.addEventListener('click', (ev) => {
        const a = ev.target.closest('a[href^="https://t.me/"]');
        if (!a) return;
        ev.preventDefault();
        tgApp.HapticFeedback?.impactOccurred('light');
        tgApp.openTelegramLink(a.href);
      });
    }

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, d) => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let downOutside = false;
      elDialog.addEventListener('pointerdown', (e) => { downOutside = elDialog.matches(':modal') && outside(e, elDialog); });
      elDialog.addEventListener('pointerup', (e) => { if (downOutside && outside(e, elDialog)) elDialog.close(); });
    }
    tgApp?.BackButton?.onClick(() => { if (elDialog.open) elDialog.close(); });
    elDialog.addEventListener('close', () => {
      elDialog.returnValue = '';
      activeOrderId = null;
      elDialog.classList.remove('is-docked');
      document.body.classList.remove('has-detail');
      markSelected();
      tgApp?.BackButton?.hide();
    });

    document.body.classList.toggle('view-kanban', viewMode === 'kanban');
    document.querySelectorAll('.view-toggle [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === viewMode)));
    loadOrders();
    if (location.hash === '#analytics') setPage('analytics');
  </script>
</body>
</html>`;
}
