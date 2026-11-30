/*
 * Админка заявок ttx.dev (/admin) — работает в браузере и как Telegram Mini App.
 * Палитра и типографика ttx.dev (Onest, чернила #2B3FB8 / #9AAAFF, бумага/графит, маркер #FFE866)
 * в компактной карточной компоновке с нижней навигацией и монохромными SVG-иконками.
 * Файлы в приложении и БД не хранятся — ссылки ведут прямо на сообщение в Telegram.
 */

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
    --ink-hover: #B8C3FF;
    --ink-soft: rgba(154, 170, 255, .13);
    --marker: rgba(255, 232, 102, .22);
    --marker-text: #F7E99B;
    --ok: #5BC48A;
    --ok-soft: rgba(91, 196, 138, .14);
    --warn: #E8A849;
    --warn-soft: rgba(232, 168, 73, .14);
    --bad: #FF8A80;
    --bad-soft: rgba(255, 138, 128, .14);
    --brand-bg: #1B1E22;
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
    --ink-hover: #22339A;
    --ink-soft: rgba(43, 63, 184, .09);
    --marker: #FFE866;
    --marker-text: #1E2126;
    --ok: #1E7B46;
    --ok-soft: rgba(30, 123, 70, .10);
    --warn: #9A5B08;
    --warn-soft: rgba(180, 110, 10, .11);
    --bad: #B42318;
    --bad-soft: rgba(180, 35, 24, .10);
    --brand-bg: #FCFCFB;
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
    .head {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .brand-icon { width: 38px; height: 38px; flex: none; }
    h1 { margin: 0; font-size: 17px; font-weight: 600; letter-spacing: -0.01em; }
    .sub { font-size: 12.5px; color: var(--pencil); margin-top: 1px; }
    p.desc { margin: 0 0 18px; color: var(--pencil); font-size: 13.5px; line-height: 1.5; }
    .tg-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      min-height: 44px;
      padding: 10px 16px;
      border: 0;
      border-radius: 11px;
      background: var(--ink-solid);
      color: #fff;
      font: 600 14px/1 var(--font);
      cursor: pointer;
      transition: opacity .15s;
    }
    .tg-btn:hover { opacity: .92; }
    .tg-btn:disabled { opacity: .55; cursor: wait; }
    .tg-btn svg { width: 17px; height: 17px; }
    .status {
      margin-top: 12px;
      font-size: 13px;
      color: var(--ink);
      min-height: 18px;
      text-align: center;
    }
    .status a { color: var(--ink); }
    .hint {
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--line);
      font-size: 12.5px;
      color: var(--pencil);
      line-height: 1.5;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
      font-size: 12px;
      background: var(--sheet-2);
      border: 1px solid var(--line);
      padding: 1px 6px;
      border-radius: 6px;
      color: var(--text);
    }
    .err {
      margin-bottom: 14px;
      background: var(--bad-soft);
      color: var(--bad);
      padding: 9px 12px;
      border-radius: 10px;
      font-size: 13px;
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

    // Автовход внутри Telegram Mini App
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
      max-width: 760px;
      margin: 0 auto;
      padding: calc(12px + var(--safe-top)) 14px calc(84px + var(--safe-bottom));
    }
    @media (min-width: 820px) {
      .app { padding: 20px 24px 48px; }
    }

    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }
    .brand-icon { width: 36px; height: 36px; flex: none; }
    .brand-title {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: -0.015em;
      line-height: 1.2;
    }
    .brand-sub {
      font-size: 12.5px;
      color: var(--pencil);
      margin-top: 1px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .top-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: none;
    }
    .icon-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--pencil);
      display: grid;
      place-items: center;
      cursor: pointer;
      transition: background .15s, color .15s;
    }
    .icon-btn:hover { background: var(--sheet); color: var(--text); border-color: var(--line); }
    .icon-btn.is-active { background: var(--ink-soft); color: var(--ink); border-color: transparent; }
    .icon-btn svg { width: 18px; height: 18px; }

    body.is-tg-webapp .logout-form { display: none; }

    .summary-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 13px 15px;
      background: var(--sheet);
      border: 1px solid var(--line);
      border-radius: 14px;
      margin-bottom: 12px;
    }
    .summary-left {
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }
    .summary-left svg { width: 18px; height: 18px; color: var(--pencil); flex: none; }
    .summary-main { font-size: 14px; font-weight: 500; line-height: 1.3; }
    .summary-sub { font-size: 12.5px; color: var(--pencil); margin-top: 2px; }
    .summary-num {
      flex: none;
      padding: 6px 12px;
      border-radius: 10px;
      background: var(--sheet-2);
      border: 1px solid var(--line);
      font-size: 13px;
      color: var(--pencil);
      display: flex;
      align-items: baseline;
      gap: 4px;
    }
    .summary-num b { font-size: 18px; font-weight: 700; color: var(--text); line-height: 1; }

    .search-wrap {
      margin-bottom: 10px;
      display: none;
    }
    .search-wrap.is-open { display: block; }
    .search-box {
      position: relative;
      display: flex;
      align-items: center;
    }
    .search-box svg {
      position: absolute;
      left: 12px;
      width: 16px;
      height: 16px;
      color: var(--pencil);
      pointer-events: none;
    }
    .search-input {
      width: 100%;
      min-height: 40px;
      padding: 8px 36px 8px 36px;
      border-radius: 11px;
      border: 1px solid var(--line);
      background: var(--sheet);
      color: var(--text);
      font: inherit;
      font-size: 13.5px;
    }
    .search-input:focus { outline: 2px solid var(--ink); outline-offset: -1px; }
    .search-clear {
      position: absolute;
      right: 6px;
      width: 28px;
      height: 28px;
      border: 0;
      background: transparent;
      color: var(--pencil);
      border-radius: 7px;
      cursor: pointer;
      display: none;
      place-items: center;
    }
    .search-clear.is-show { display: grid; }
    .search-clear:hover { color: var(--text); background: var(--sheet-2); }

    .stage-strip {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
      margin-bottom: 14px;
      padding-bottom: 2px;
      -webkit-overflow-scrolling: touch;
    }
    .stage-strip::-webkit-scrollbar { display: none; }
    .chip {
      flex: 0 0 auto;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: 32px;
      padding: 5px 11px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: var(--sheet);
      color: var(--pencil);
      font: 500 12.5px/1 var(--font);
      cursor: pointer;
      white-space: nowrap;
      transition: border-color .15s, background .15s, color .15s;
    }
    .chip:hover { color: var(--text); border-color: var(--pencil); }
    .chip[aria-pressed="true"] {
      background: var(--ink-soft);
      border-color: var(--ink);
      color: var(--ink);
      font-weight: 600;
    }
    .chip .cnt { opacity: .75; font-size: 11.5px; }

    .section-label {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--pencil);
      margin: 4px 2px 10px;
    }

    .cards {
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .order-card {
      position: relative;
      background: var(--sheet);
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 13px 15px 13px 18px;
      cursor: pointer;
      transition: border-color .15s, background .15s;
    }
    .order-card::before {
      content: "";
      position: absolute;
      left: 0;
      top: 10px;
      bottom: 10px;
      width: 3px;
      border-radius: 0 3px 3px 0;
      background: var(--stage-bar, var(--ink));
    }
    .order-card:hover { border-color: color-mix(in srgb, var(--ink) 45%, var(--line)); }

    .order-card[data-tone="new"]  { --stage-bar: var(--ink); }
    .order-card[data-tone="mid"]  { --stage-bar: var(--warn); }
    .order-card[data-tone="work"] { --stage-bar: #6b8afd; }
    .order-card[data-tone="done"] { --stage-bar: var(--ok); }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 5px;
    }
    .card-eyebrow {
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--pencil);
    }
    .card-right-top {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: none;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
      line-height: 1.25;
      white-space: nowrap;
    }
    .badge[data-tone="new"]  { background: var(--ink-soft); color: var(--ink); }
    .badge[data-tone="mid"]  { background: var(--warn-soft); color: var(--warn); }
    .badge[data-tone="work"] { background: rgba(107, 138, 253, .14); color: var(--ink); }
    .badge[data-tone="done"] { background: var(--ok-soft); color: var(--ok); }

    .chev { width: 15px; height: 15px; color: var(--pencil); opacity: .7; }

    .card-main {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 6px;
    }
    .card-client {
      font-size: 15.5px;
      font-weight: 600;
      letter-spacing: -0.01em;
      color: var(--text);
      line-height: 1.3;
    }
    .card-company {
      font-size: 12.5px;
      color: var(--pencil);
      margin-top: 1px;
    }
    .card-sum {
      flex: none;
      font-size: 13.5px;
      font-weight: 700;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--marker);
      color: var(--marker-text);
      white-space: nowrap;
    }
    .card-sum.is-none {
      background: transparent;
      color: var(--pencil);
      font-weight: 500;
      font-size: 12.5px;
      padding: 0;
    }

    .card-task {
      font-size: 13px;
      color: var(--pencil);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin-bottom: 9px;
      line-height: 1.45;
    }

    .card-foot {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      padding-top: 8px;
      border-top: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
    }
    .file-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 8px;
      background: var(--ink-soft);
      color: var(--ink);
      text-decoration: none;
      font-size: 12px;
      font-weight: 500;
      max-width: 100%;
    }
    .file-pill:hover { opacity: .85; }
    .file-pill svg { width: 13px; height: 13px; flex: none; }
    .file-pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    .tag-pill {
      padding: 3px 7px;
      border: 0;
      border-radius: 6px;
      background: var(--sheet-2);
      color: var(--pencil);
      font: 500 11.5px/1.2 var(--font);
      cursor: pointer;
    }
    .tag-pill:hover { color: var(--ink); background: var(--ink-soft); }

    .empty-state {
      text-align: center;
      padding: 44px 20px;
      color: var(--pencil);
      background: var(--sheet);
      border: 1px solid var(--line);
      border-radius: 14px;
      font-size: 13.5px;
    }

    .bottom-nav {
      position: fixed;
      left: 0; right: 0; bottom: 0;
      z-index: 30;
      background: color-mix(in srgb, var(--sheet) 94%, transparent);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-top: 1px solid var(--line);
      padding: 6px 8px calc(6px + var(--safe-bottom));
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 4px;
    }
    .nav-item {
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 3px;
      padding: 4px 2px;
      border: 0;
      background: transparent;
      color: var(--pencil);
      font: 500 11px/1.2 var(--font);
      cursor: pointer;
    }
    .nav-pill {
      position: relative;
      width: 48px;
      height: 28px;
      border-radius: 999px;
      display: grid;
      place-items: center;
      transition: background .15s, color .15s;
    }
    .nav-pill svg { width: 18px; height: 18px; }
    .nav-item[aria-current="page"] { color: var(--ink); font-weight: 600; }
    .nav-item[aria-current="page"] .nav-pill { background: var(--ink-soft); color: var(--ink); }
    .nav-dot {
      position: absolute;
      top: 1px;
      right: 6px;
      min-width: 16px;
      height: 16px;
      padding: 0 4px;
      border-radius: 999px;
      background: var(--ink-solid);
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      display: grid;
      place-items: center;
    }

    @media (min-width: 820px) {
      .bottom-nav {
        position: static;
        background: var(--sheet);
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 4px;
        margin-bottom: 14px;
        backdrop-filter: none;
      }
      .nav-item {
        flex-direction: row;
        gap: 7px;
        padding: 7px 10px;
        border-radius: 9px;
        font-size: 13px;
      }
      .nav-item[aria-current="page"] { background: var(--ink-soft); }
      .nav-pill { width: auto; height: auto; background: transparent !important; }
      .nav-dot { position: static; margin-left: 2px; }
    }

    dialog {
      border: 1px solid var(--line);
      border-radius: 16px;
      background: var(--sheet);
      color: var(--text);
      padding: 0;
      width: min(560px, calc(100vw - 20px));
      max-height: calc(var(--tg-viewport-stable-height, 90svh) - 24px - var(--safe-top));
      box-shadow: 0 24px 64px rgba(0, 0, 0, .55);
    }
    dialog[open] {
      display: flex;
      flex-direction: column;
    }
    dialog:modal {
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      background: rgba(8, 10, 14, .68);
      backdrop-filter: blur(3px);
      overflow: hidden;
      overscroll-behavior: contain;
    }

    .dlg-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 15px 18px;
      border-bottom: 1px solid var(--line);
    }
    .dlg-head h1 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
    .dlg-sub { font-size: 12px; color: var(--pencil); margin-top: 2px; }
    .dlg-body {
      padding: 16px 18px calc(18px + var(--safe-bottom));
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .dlg-block-title {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--pencil);
      margin: 0 0 8px;
    }

    .status-controls {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .select-input {
      flex: 1 1 180px;
      min-height: 38px;
      padding: 7px 10px;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: var(--paper);
      color: var(--text);
      font: 500 13.5px/1.2 var(--font);
      cursor: pointer;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 38px;
      padding: 7px 12px;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: var(--sheet-2);
      color: var(--text);
      font: 500 13px/1 var(--font);
      cursor: pointer;
      text-decoration: none;
    }
    .btn:hover { border-color: var(--pencil); }
    .btn:disabled { opacity: .45; cursor: not-allowed; }
    .btn-ink { background: var(--ink-solid); border-color: transparent; color: #fff; }
    .btn-ink:hover { opacity: .92; }
    .btn svg { width: 15px; height: 15px; }

    .info-card {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 10px 13px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .info-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
      font-size: 13.5px;
    }
    .info-k { color: var(--pencil); flex: none; font-size: 13px; }
    .info-v { text-align: right; color: var(--text); word-break: break-word; }
    .info-v a { color: var(--ink); text-decoration: none; }
    .info-v a:hover { text-decoration: underline; }

    .task-text {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px 13px;
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 13.5px;
      line-height: 1.5;
    }

    .hist-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .hist-list li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12.5px;
      color: var(--pencil);
      padding: 6px 10px;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 9px;
    }
    .hist-list b { color: var(--text); font-weight: 600; }

    .toast {
      position: fixed;
      left: 50%;
      bottom: calc(76px + var(--safe-bottom));
      transform: translateX(-50%) translateY(8px);
      padding: 9px 14px;
      border-radius: 10px;
      background: var(--text);
      color: var(--paper);
      font-size: 13px;
      font-weight: 500;
      opacity: 0;
      pointer-events: none;
      transition: opacity .18s, transform .18s;
      z-index: 99;
      white-space: nowrap;
      max-width: calc(100vw - 32px);
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    @media (min-width: 820px) {
      .toast { bottom: 22px; }
    }
  </style>
</head>
<body>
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
        <button type="button" class="icon-btn" id="searchToggle" aria-label="Поиск" title="Поиск">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        </button>
        <button type="button" class="icon-btn" id="themeToggle" aria-label="Сменить тему" title="Сменить тему">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>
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

    <nav class="bottom-nav" id="bottomNav" aria-label="Разделы заявок">
      <button type="button" class="nav-item" data-tab="all" aria-current="page">
        <span class="nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h6"/></svg>
        </span>
        <span>Все</span>
      </button>
      <button type="button" class="nav-item" data-tab="new">
        <span class="nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
          <span class="nav-dot" id="newBadge" style="display:none">0</span>
        </span>
        <span>Новые</span>
      </button>
      <button type="button" class="nav-item" data-tab="active">
        <span class="nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/></svg>
        </span>
        <span>В работе</span>
      </button>
      <button type="button" class="nav-item" data-tab="done">
        <span class="nav-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </span>
        <span>Завершено</span>
      </button>
    </nav>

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

    <div class="search-wrap" id="searchWrap">
      <div class="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input type="search" id="searchInput" class="search-input" placeholder="Клиент, компания, задача или #тег" aria-label="Поиск заявок" />
        <button type="button" class="search-clear" id="searchClear" aria-label="Очистить поиск">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
    </div>

    <div class="stage-strip" id="stageStrip" role="group" aria-label="Фильтр по этапу"></div>

    <div class="section-label">
      <span id="listHeading">Все заявки</span>
      <span id="listCount"></span>
    </div>

    <div class="cards" id="ordersList" aria-live="polite">
      <div class="empty-state">Загружаем заявки…</div>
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

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script>
    const STATUSES = ${statusesJson};
    const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.id, s]));
    const STAGE_TONE = {
      new: 'new',
      estimate: 'mid',
      negotiate: 'mid',
      contract: 'mid',
      mvp: 'work',
      dev: 'work',
      warranty: 'work',
      done: 'done',
    };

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

    const elList = document.getElementById('ordersList');
    const elStageStrip = document.getElementById('stageStrip');
    const elSearchWrap = document.getElementById('searchWrap');
    const elSearchToggle = document.getElementById('searchToggle');
    const elSearch = document.getElementById('searchInput');
    const elSearchClear = document.getElementById('searchClear');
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
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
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

    function matchesTab(o, tab) {
      if (tab === 'all') return true;
      if (tab === 'new') return o.status === 'new' || o.status === 'estimate';
      if (tab === 'active') return !['new', 'estimate', 'done'].includes(o.status);
      if (tab === 'done') return o.status === 'done';
      return true;
    }

    function getFiltered() {
      const q = searchQuery.trim().toLowerCase();
      return orders.filter((o) => {
        if (!matchesTab(o, activeTab)) return false;
        if (activeStage !== 'all' && o.status !== activeStage) return false;
        if (!q) return true;
        const hay = [
          '#' + o.id, o.client.name, o.client.company, o.client.email, o.client.phone,
          o.client.message, o.client.estimate, o.country, ...(o.tags || []),
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }

    function renderSummary() {
      const total = orders.length;
      const newCnt = orders.filter((o) => o.status === 'new' || o.status === 'estimate').length;
      const activeCnt = orders.filter((o) => o.status !== 'done').length;

      document.getElementById('summaryTotal').textContent = String(total);
      document.getElementById('summaryMain').textContent =
        activeCnt ? ('В работе ' + activeCnt + ' из ' + total) : (total ? 'Все заявки завершены' : 'Пока нет заявок');
      document.getElementById('summarySub').textContent =
        newCnt ? ('Новых и на оценке: ' + newCnt) : 'Новых заявок нет';

      const badge = document.getElementById('newBadge');
      if (newCnt > 0) {
        badge.textContent = String(newCnt);
        badge.style.display = 'grid';
      } else {
        badge.style.display = 'none';
      }
    }

    function renderStageStrip() {
      const tabOrders = orders.filter((o) => matchesTab(o, activeTab));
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

      const items = [{ id: 'all', label: 'Все этапы' }, ...visibleStages];
      elStageStrip.innerHTML = items
        .map((s) =>
          '<button type="button" class="chip" data-stage="' + esc(s.id) + '" aria-pressed="' + (activeStage === s.id ? 'true' : 'false') + '">' +
            esc(s.label) + '<span class="cnt">' + (counts[s.id] || 0) + '</span>' +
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
      const list = getFiltered();
      const tabTitles = { all: 'Все заявки', new: 'Новые и на оценке', active: 'В работе', done: 'Завершённые' };
      document.getElementById('listHeading').textContent = searchQuery.trim()
        ? 'Поиск: ' + searchQuery.trim()
        : tabTitles[activeTab];
      document.getElementById('listCount').textContent = list.length ? String(list.length) : '';

      if (!list.length) {
        elList.innerHTML = '<div class="empty-state">Заявок в этом списке пока нет.</div>';
        return;
      }

      const chevSvg = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';

      elList.innerHTML = list
        .map((o) => {
          const st = STATUS_MAP[o.status] || STATUSES[0];
          const tone = STAGE_TONE[o.status] || 'new';
          const metaParts = ['№ ' + o.id, fmtShortDate(o.created_at), o.country].filter(Boolean);
          const sumHtml = o.estimate.total
            ? '<span class="card-sum">' + esc(o.estimate.total) + '</span>'
            : '<span class="card-sum is-none">без расчёта</span>';

          const filesHtml = renderFilesPills(o);
          const tagsHtml = (o.tags || [])
            .slice(0, 5)
            .map((t) => '<button type="button" class="tag-pill" data-tag="' + esc(t) + '" data-stop="1">' + esc(t) + '</button>')
            .join('');

          return '<article class="order-card" data-open="' + o.id + '" data-tone="' + tone + '" tabindex="0" role="button">' +
            '<div class="card-top">' +
              '<span class="card-eyebrow">' + esc(metaParts.join(' · ')) + '</span>' +
              '<div class="card-right-top">' +
                '<span class="badge" data-tone="' + tone + '">' + esc(st.label) + '</span>' +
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
            ((filesHtml || tagsHtml) ? '<div class="card-foot">' + filesHtml + tagsHtml + '</div>' : '') +
          '</article>';
        })
        .join('');

      elList.querySelectorAll('.order-card').forEach((card) => {
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('[data-stop]')) return;
          openOrderModal(Number(card.dataset.open));
        });
        card.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            openOrderModal(Number(card.dataset.open));
          }
        });
      });

      elList.querySelectorAll('[data-tag]').forEach((btn) => {
        btn.addEventListener('click', () => {
          searchQuery = btn.dataset.tag;
          elSearch.value = searchQuery;
          elSearchWrap.classList.add('is-open');
          elSearchToggle.classList.add('is-active');
          elSearchClear.classList.add('is-show');
          renderCards();
        });
      });
    }

    function openOrderModal(orderId) {
      const o = orders.find((x) => x.id === orderId);
      if (!o) return;
      activeOrderId = orderId;

      const idx = Math.max(0, STATUSES.findIndex((s) => s.id === o.status));

      elDialogTitle.textContent = o.client.name;
      elDialogSub.textContent = 'Заявка № ' + o.id + ' · ' + fmtShortDate(o.created_at) + (o.country ? ' · ' + o.country : '');

      const opts = STATUSES.map((s) =>
        '<option value="' + esc(s.id) + '"' + (s.id === o.status ? ' selected' : '') + '>' + esc(s.label) + '</option>'
      ).join('');

      const nextStage = idx < STATUSES.length - 1 ? STATUSES[idx + 1] : null;
      const clientRows = [
        o.client.company ? ['Компания', esc(o.client.company)] : null,
        ['Email', '<a href="mailto:' + esc(o.client.email) + '">' + esc(o.client.email) + '</a>'],
        o.client.phone ? ['Контакт', esc(o.client.phone)] : null,
        o.client.language ? ['Язык сайта', esc(o.client.language)] : null,
        o.estimate.cardCode ? ['Визитка', esc(o.estimate.cardCode)] : null,
      ].filter(Boolean);

      const estRows = (o.estimate.rows || [])
        .map(([k, v]) => '<div class="info-row"><span class="info-k">' + esc(k) + '</span><span class="info-v">' + esc(v) + '</span></div>')
        .join('');

      const filesHtml = renderFilesPills(o);
      const histHtml = (o.history || [])
        .map((h) => {
          const hs = STATUS_MAP[h.status] || { label: h.status };
          return '<li><b>' + esc(hs.label) + '</b><span>' + fmtShortDate(h.at) + (h.by ? ' · ' + esc(h.by) : '') + '</span></li>';
        })
        .join('');

      elDialogBody.innerHTML =
        '<div>' +
          '<div class="dlg-block-title">Статус (' + (idx + 1) + ' из ' + STATUSES.length + ')</div>' +
          '<div class="status-controls">' +
            '<select class="select-input" id="dlgStatusSelect" aria-label="Статус заявки">' + opts + '</select>' +
            (nextStage ? '<button type="button" class="btn btn-ink" id="dlgNextBtn">' + esc(nextStage.label) + '</button>' : '') +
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
                '<div class="info-row"><span class="info-k">Итого</span><span class="info-v"><span class="card-sum">' + esc(o.estimate.total) + '</span></span></div>' +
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
        '</div>';

      elDialogBody.querySelector('#dlgStatusSelect')?.addEventListener('change', (ev) => {
        updateStatus(o.id, ev.target.value, ev.target);
      });
      elDialogBody.querySelector('#dlgNextBtn')?.addEventListener('click', (ev) => {
        if (nextStage) updateStatus(o.id, nextStage.id, ev.currentTarget);
      });

      if (!elDialog.open) {
        elDialog.showModal();
        tgApp?.BackButton?.show();
        tgApp?.HapticFeedback?.impactOccurred('light');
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
      } catch (err) {
        tgApp?.HapticFeedback?.notificationOccurred('error');
        showToast('Ошибка: ' + err.message);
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
        renderSummary();
        renderStageStrip();
        renderCards();
      } catch (err) {
        elList.innerHTML = '<div class="empty-state">Не удалось загрузить заявки: ' + esc(err.message) + '</div>';
      }
    }

    document.querySelectorAll('#bottomNav .nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        activeStage = 'all';
        document.querySelectorAll('#bottomNav .nav-item').forEach((b) => b.removeAttribute('aria-current'));
        btn.setAttribute('aria-current', 'page');
        tgApp?.HapticFeedback?.impactOccurred('light');
        renderStageStrip();
        renderCards();
      });
    });

    elSearchToggle.addEventListener('click', () => {
      const open = elSearchWrap.classList.toggle('is-open');
      elSearchToggle.classList.toggle('is-active', open);
      if (open) elSearch.focus();
    });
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

    document.getElementById('themeToggle').addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('ttx:admin-theme', next); } catch {}
      tgApp?.HapticFeedback?.impactOccurred('light');
    });

    document.getElementById('refreshBtn').addEventListener('click', () => {
      tgApp?.HapticFeedback?.impactOccurred('light');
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
      elDialog.addEventListener('pointerdown', (e) => { downOutside = outside(e, elDialog); });
      elDialog.addEventListener('pointerup', (e) => { if (downOutside && outside(e, elDialog)) elDialog.close(); });
    }
    tgApp?.BackButton?.onClick(() => { if (elDialog.open) elDialog.close(); });
    elDialog.addEventListener('close', () => {
      elDialog.returnValue = '';
      activeOrderId = null;
      tgApp?.BackButton?.hide();
    });

    loadOrders();
  </script>
</body>
</html>`;
}
