/*
 * HTML-интерфейс админки заявок ttx.dev (/admin).
 * Авторизация через Telegram-бота (подписанная HttpOnly-сессия).
 * Файлы в админке и БД не хранятся — ссылки ведут прямо на сообщение в Telegram.
 */

export function renderLoginHtml({ botUsername, error } = {}) {
  const botTag = botUsername ? '@' + escapeHtml(botUsername) : 'боту';
  const errHtml = error ? `<p class="err">${escapeHtml(error)}</p>` : '';
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Вход · Заявки ttx.dev</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    :root {
      color-scheme: dark light;
      --bg: var(--tg-theme-bg-color, #0e1621);
      --surface: var(--tg-theme-secondary-bg-color, #17212b);
      --text: var(--tg-theme-text-color, #f2f5f8);
      --muted: var(--tg-theme-hint-color, #8b9bb0);
      --link: var(--tg-theme-link-color, #6ab2f2);
      --tg: var(--tg-theme-button-color, #2aabee);
      --tg-text: var(--tg-theme-button-text-color, #ffffff);
      --border: color-mix(in srgb, var(--text) 14%, transparent);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100svh;
      display: grid;
      place-items: center;
      padding: 20px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    }
    .card {
      width: min(400px, 100%);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 28px 24px;
      text-align: center;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.45);
    }
    h1 { margin: 0 0 8px; font-size: 20px; }
    p { margin: 0 0 18px; color: var(--muted); font-size: 14px; line-height: 1.5; }
    .tg-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 12px 16px;
      border: 0;
      border-radius: 10px;
      background: var(--tg);
      color: var(--tg-text);
      font: inherit;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
    }
    .tg-btn:hover { filter: brightness(1.08); }
    .tg-btn:disabled { opacity: 0.6; cursor: wait; }
    .status {
      margin-top: 14px;
      font-size: 13px;
      color: var(--link);
      min-height: 20px;
    }
    .status a { color: var(--link); }
    .hint {
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid var(--border);
      font-size: 12.5px;
      color: var(--muted);
    }
    code {
      background: rgba(255, 255, 255, 0.08);
      padding: 1px 6px;
      border-radius: 5px;
      color: var(--text);
    }
    .err {
      background: rgba(200, 60, 60, 0.18);
      border: 1px solid rgba(220, 80, 80, 0.5);
      color: #ffb3b3;
      padding: 8px 12px;
      border-radius: 8px;
      font-size: 13px;
    }
  </style>
</head>
<body>
  <main class="card">
    <h1>📋 Заявки · ttx.dev</h1>
    <p>Подтверди вход через Telegram-бота — без логинов и паролей.</p>
    ${errHtml}
    <button type="button" class="tg-btn" id="loginBtn">✈️ Войти через Telegram</button>
    <div class="status" id="status" role="status" aria-live="polite"></div>
    <div class="hint">
      Или просто отправь команду <code>/admin</code> ${botTag} в Telegram — он пришлёт одноразовую ссылку для входа.
    </div>
  </main>

  <script>
    const btn = document.getElementById('loginBtn');
    const st = document.getElementById('status');
    let pollTimer = null;

    // Автоматический вход внутри Telegram Mini App через подписанный initData
    (async () => {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (!tg || !tg.initData) return;
      tg.ready();
      tg.expand();
      btn.disabled = true;
      st.textContent = 'Выполняется вход через Telegram Mini App…';
      try {
        const res = await fetch('/admin/auth/webapp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ initData: tg.initData }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error === 'unauthorized' ? 'У этого Telegram-аккаунта нет доступа к админке.' : (data.error || 'HTTP ' + res.status));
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
        st.innerHTML = 'Нажми <b>Start</b> в Telegram…<br><a href="' + data.tg_url + '" target="_blank" rel="noopener">Открыть Telegram ещё раз ↗</a>';

        const deadline = Date.now() + 5 * 60 * 1000;
        pollTimer = setInterval(async () => {
          if (Date.now() > deadline) {
            clearInterval(pollTimer);
            btn.disabled = false;
            st.textContent = 'Время ожидания истекло. Попробуй ещё раз.';
            return;
          }
          try {
            const p = await fetch('/admin/auth/poll?token=' + encodeURIComponent(data.token), { cache: 'no-store' });
            const pd = await p.json().catch(() => ({}));
            if (pd.approved) {
              clearInterval(pollTimer);
              st.textContent = '✅ Вход подтверждён, открываем админку…';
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
  const userLabel = session && session.name ? escapeHtml(session.name) : '';
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Заявки · ttx.dev</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    :root {
      color-scheme: dark light;
      --bg: var(--tg-theme-bg-color, #0e1621);
      --surface: var(--tg-theme-secondary-bg-color, #17212b);
      --surface-2: color-mix(in srgb, var(--surface) 82%, var(--text) 8%);
      --border: color-mix(in srgb, var(--text) 14%, transparent);
      --text: var(--tg-theme-text-color, #f2f5f8);
      --muted: var(--tg-theme-hint-color, #8b9bb0);
      --link: var(--tg-theme-link-color, #6ab2f2);
      --primary: var(--tg-theme-button-color, #2b6cb0);
      --primary-text: var(--tg-theme-button-text-color, #ffffff);
      --success: #2f7d4a;
      --danger: #a83232;
      --mark-bg: rgba(255, 204, 0, 0.18);
      --mark-text: #eab308;
      --safe-top: calc(var(--tg-safe-area-inset-top, env(safe-area-inset-top, 0px)) + var(--tg-content-safe-area-inset-top, 0px));
      --safe-bottom: var(--tg-safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
    }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: var(--tg-viewport-stable-height, 100svh);
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      font-size: 14px;
      line-height: 1.45;
      -webkit-tap-highlight-color: transparent;
    }

    .wrap {
      max-width: 1280px;
      margin: 0 auto;
      padding: calc(16px + var(--safe-top)) 16px calc(32px + var(--safe-bottom));
    }

    body.is-tg-webapp .wrap {
      padding-inline: 12px;
    }
    body.is-tg-webapp .logout-form {
      display: none;
    }

    header.topbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 18px;
    }
    header.topbar h1 {
      margin: 0;
      font-size: 20px;
      font-weight: 700;
    }
    .topbar-meta {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--muted);
      font-size: 13px;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
    }
    .btn:hover { filter: brightness(1.14); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary { background: var(--primary); color: var(--primary-text); border-color: transparent; }
    .btn-success { background: var(--success); color: #fff; border-color: transparent; }
    .btn-sm { padding: 4px 9px; font-size: 12.5px; }

    /* Filters */
    .controls {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-bottom: 16px;
    }
    .search-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .search-input {
      flex: 1 1 260px;
      padding: 9px 12px;
      border-radius: 9px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font: inherit;
    }
    .search-input:focus { outline: 2px solid var(--link); outline-offset: 1px; }

    .pills {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    @media (max-width: 640px) {
      .pills {
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        padding-bottom: 2px;
        -webkit-overflow-scrolling: touch;
      }
      .pills::-webkit-scrollbar { display: none; }
      .pill { flex: 0 0 auto; white-space: nowrap; }
      .table-wrapper { max-block-size: none; overflow: visible; background: transparent; border: 0; }
      .orders-table tr { margin: 0 0 10px; }
      dialog { width: calc(100vw - 16px); max-height: calc(var(--tg-viewport-stable-height, 100svh) - 24px - var(--safe-top)); }
    }
    @media (pointer: coarse) {
      .btn, .pill, .status-select, .search-input { min-height: 38px; }
    }
    .pill {
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--muted);
      font: inherit;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .pill:hover { color: var(--text); border-color: var(--link); }
    .pill[aria-pressed="true"] {
      background: var(--primary);
      border-color: var(--primary);
      color: #fff;
    }
    .pill .cnt {
      opacity: 0.8;
      margin-left: 4px;
      font-weight: 500;
    }

    /* Responsive table (modern-web-guidance: responsive-table) */
    .table-wrapper {
      overflow: auto;
      max-inline-size: 100%;
      max-block-size: min(74vh, 820px);
      container-type: inline-size;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
    }
    .table-wrapper:focus-visible { outline: 2px solid var(--link); }

    table.orders-table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      --label-2: "Статус";
      --label-3: "Расчёт";
      --label-4: "Файлы";
      --label-5: "Теги";
      --label-6: "Действия";
    }
    .orders-table caption {
      position: absolute;
      width: 1px; height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .orders-table thead {
      position: sticky;
      inset-block-start: 0;
      z-index: 2;
      background: var(--surface-2);
    }
    .orders-table th,
    .orders-table td {
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      text-align: left;
      vertical-align: top;
    }
    .orders-table thead th {
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
      white-space: nowrap;
    }
    .orders-table tbody th {
      position: sticky;
      inset-inline-start: 0;
      z-index: 1;
      background: var(--surface);
      font-weight: 600;
      min-width: 190px;
    }
    .orders-table tbody tr:hover td,
    .orders-table tbody tr:hover th {
      background: #1b2836;
    }

    @container (width < 760px) {
      .orders-table,
      .orders-table thead,
      .orders-table tbody,
      .orders-table tr,
      .orders-table th,
      .orders-table td {
        display: block;
      }
      .orders-table thead {
        display: none;
      }
      .orders-table tr {
        margin: 10px;
        border: 1px solid var(--border);
        border-radius: 10px;
        overflow: hidden;
        background: var(--surface);
      }
      .orders-table tbody th {
        position: sticky;
        inset-block-start: 0;
        z-index: 2;
        background: var(--surface-2);
        border-bottom: 1px solid var(--border);
      }
      .orders-table td {
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      }
      .orders-table td:last-child { border-bottom: 0; }
      .orders-table td:nth-child(2)::before { content: var(--label-2) ": "; font-weight: 600; color: var(--muted); }
      .orders-table td:nth-child(3)::before { content: var(--label-3) ": "; font-weight: 600; color: var(--muted); }
      .orders-table td:nth-child(4)::before { content: var(--label-4) ": "; font-weight: 600; color: var(--muted); }
      .orders-table td:nth-child(5)::before { content: var(--label-5) ": "; font-weight: 600; color: var(--muted); }
      .orders-table td:nth-child(6)::before { content: var(--label-6) ": "; font-weight: 600; color: var(--muted); }
    }

    .client-name { font-weight: 700; color: var(--text); }
    .client-sub { font-size: 12px; color: var(--muted); margin-top: 2px; }
    .sum-badge {
      display: inline-block;
      background: var(--mark-bg);
      color: var(--mark-text);
      padding: 2px 7px;
      border-radius: 6px;
      font-weight: 700;
      font-size: 13px;
      white-space: nowrap;
    }

    .status-select {
      padding: 5px 8px;
      border-radius: 7px;
      border: 1px solid var(--border);
      background: var(--bg);
      color: var(--text);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }

    .file-link {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin: 2px 4px 2px 0;
      padding: 3px 8px;
      border-radius: 6px;
      background: rgba(106, 178, 242, 0.12);
      color: var(--link);
      text-decoration: none;
      font-size: 12.5px;
      white-space: nowrap;
    }
    .file-link:hover { background: rgba(106, 178, 242, 0.22); }

    .tag-btn {
      display: inline-block;
      margin: 2px 4px 2px 0;
      padding: 1px 6px;
      border: 0;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.06);
      color: var(--link);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .tag-btn:hover { background: rgba(106, 178, 242, 0.2); }

    .empty {
      padding: 40px 20px;
      text-align: center;
      color: var(--muted);
    }

    /* Native Modal Dialog (modern-web-guidance: dialog + prevent-page-scroll-under-modal-dialog) */
    dialog {
      border: 1px solid var(--border);
      border-radius: 14px;
      background: var(--surface);
      color: var(--text);
      padding: 0;
      width: min(680px, calc(100vw - 24px));
      max-height: min(88vh, 840px);
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6);
    }
    dialog[open] {
      display: flex;
      flex-direction: column;
    }
    dialog:modal {
      overscroll-behavior: contain;
    }
    dialog::backdrop {
      background: rgba(5, 10, 16, 0.72);
      backdrop-filter: blur(2px);
      overflow: hidden;
      overscroll-behavior: contain;
    }

    .dlg-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      background: var(--surface-2);
    }
    .dlg-head h1 {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
    }
    .dlg-body {
      padding: 16px 18px 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .dlg-section h2 {
      margin: 0 0 8px;
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
    }
    .kv-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13.5px;
    }
    .kv-table th, .kv-table td {
      padding: 6px 9px;
      border: 1px solid var(--border);
      text-align: left;
    }
    .kv-table th {
      width: 32%;
      color: var(--muted);
      background: rgba(255, 255, 255, 0.03);
    }
    .kv-table a { color: var(--link); text-decoration: none; }
    .kv-table a:hover { text-decoration: underline; }

    .task-box {
      padding: 10px 12px;
      border-radius: 8px;
      border-left: 3px solid var(--link);
      background: rgba(106, 178, 242, 0.09);
      white-space: pre-wrap;
      word-break: break-word;
    }

    .history-list {
      margin: 0;
      padding-left: 18px;
      font-size: 13px;
      color: var(--muted);
    }
    .history-list li { margin: 4px 0; }
    .history-list b { color: var(--text); }

    .toast {
      position: fixed;
      bottom: 18px;
      right: 18px;
      padding: 9px 14px;
      border-radius: 9px;
      background: var(--surface-2);
      border: 1px solid var(--link);
      color: var(--text);
      font-size: 13px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s;
      z-index: 99;
    }
    .toast.show { opacity: 1; }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="topbar">
      <h1>📋 Заявки · ttx.dev</h1>
      <div class="topbar-meta">
        <span id="summaryText">Загрузка…</span>
        ${userLabel ? `<span>· 👤 ${userLabel}</span>` : ''}
        <button type="button" class="btn btn-sm" id="refreshBtn">↻ Обновить</button>
        <form method="POST" action="/admin/auth/logout" class="logout-form" style="margin:0">
          <button type="submit" class="btn btn-sm">Выйти</button>
        </form>
      </div>
    </header>

    <section class="controls" aria-label="Фильтры заявок">
      <div class="search-row">
        <input
          type="search"
          id="searchInput"
          class="search-input"
          placeholder="Поиск по клиенту, компании, email, задаче или #тегу…"
          aria-label="Поиск заявок"
        />
      </div>
      <div class="pills" id="statusPills" role="group" aria-label="Фильтр по статусу"></div>
    </section>

    <div tabindex="0" role="region" aria-labelledby="orders-caption" class="table-wrapper">
      <table class="orders-table">
        <caption id="orders-caption">Список заявок с сайта ttx.dev</caption>
        <thead>
          <tr>
            <th>Клиент</th>
            <th>Статус</th>
            <th>Расчёт</th>
            <th>Файлы (в Telegram)</th>
            <th>Теги</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody id="ordersBody">
          <tr><td colspan="6" class="empty">Загружаем заявки…</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <dialog id="orderDialog" closedby="any" aria-labelledby="dialogTitle">
    <div class="dlg-head">
      <h1 id="dialogTitle">Заявка</h1>
      <form method="dialog">
        <button type="submit" class="btn btn-sm" aria-label="Закрыть">✕</button>
      </form>
    </div>
    <div class="dlg-body" id="dialogBody"></div>
  </dialog>

  <div class="toast" id="toast" role="status" aria-live="polite"></div>

  <script>
    const STATUSES = ${statusesJson};
    const STATUS_MAP = Object.fromEntries(STATUSES.map((s) => [s.id, s]));

    // Telegram Mini App integration
    const tgApp = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData
      ? window.Telegram.WebApp
      : null;
    if (tgApp) {
      document.body.classList.add('is-tg-webapp');
      tgApp.ready();
      tgApp.expand();
    }

    function apiHeaders(extra) {
      const h = { ...(extra || {}) };
      if (tgApp && tgApp.initData) h['X-Telegram-Init-Data'] = tgApp.initData;
      return h;
    }

    // Открываем t.me ссылки нативно внутри Telegram Mini App
    if (tgApp && typeof tgApp.openTelegramLink === 'function') {
      document.addEventListener('click', (ev) => {
        const a = ev.target.closest('a[href^="https://t.me/"]');
        if (!a) return;
        ev.preventDefault();
        tgApp.HapticFeedback?.impactOccurred('light');
        tgApp.openTelegramLink(a.href);
      });
    }

    let orders = [];
    let activeStatus = 'all';
    let searchQuery = '';
    let activeOrderId = null;

    const elBody = document.getElementById('ordersBody');
    const elPills = document.getElementById('statusPills');
    const elSummary = document.getElementById('summaryText');
    const elSearch = document.getElementById('searchInput');
    const elDialog = document.getElementById('orderDialog');
    const elDialogTitle = document.getElementById('dialogTitle');
    const elDialogBody = document.getElementById('dialogBody');
    const elToast = document.getElementById('toast');

    let toastTimer;
    function showToast(msg) {
      elToast.textContent = msg;
      elToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => elToast.classList.remove('show'), 2600);
    }

    function esc(s) {
      return String(s == null ? '' : s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function fmtDate(unixSec) {
      if (!unixSec) return '';
      return new Intl.DateTimeFormat('ru-RU', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      }).format(new Date(unixSec * 1000));
    }

    function fmtBytes(b) {
      if (!b) return '';
      if (b < 1024) return b + ' Б';
      if (b < 1024 * 1024) return Math.round(b / 1024) + ' КБ';
      return (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
    }

    function renderPills() {
      const counts = { all: orders.length };
      for (const s of STATUSES) counts[s.id] = 0;
      for (const o of orders) counts[o.status] = (counts[o.status] || 0) + 1;

      const pills = [{ id: 'all', icon: '📋', label: 'Все' }, ...STATUSES];
      elPills.innerHTML = pills
        .map((p) => {
          const pressed = activeStatus === p.id ? 'true' : 'false';
          return '<button type="button" class="pill" data-st="' + esc(p.id) + '" aria-pressed="' + pressed + '">' +
            p.icon + ' ' + esc(p.label) + '<span class="cnt">' + (counts[p.id] || 0) + '</span></button>';
        })
        .join('');

      elPills.querySelectorAll('.pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeStatus = btn.dataset.st;
          renderPills();
          renderTable();
        });
      });

      const active = orders.filter((o) => o.status !== 'done').length;
      elSummary.textContent = 'Всего: ' + orders.length + ' · В работе: ' + active;
    }

    function filteredOrders() {
      const q = searchQuery.trim().toLowerCase();
      return orders.filter((o) => {
        if (activeStatus !== 'all' && o.status !== activeStatus) return false;
        if (!q) return true;
        const hay = [
          o.client.name, o.client.company, o.client.email, o.client.phone,
          o.client.message, o.client.estimate, o.country, ...(o.tags || []),
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }

    function renderStatusSelect(order) {
      const opts = STATUSES.map((s) =>
        '<option value="' + esc(s.id) + '"' + (s.id === order.status ? ' selected' : '') + '>' +
          s.icon + ' ' + esc(s.label) +
        '</option>'
      ).join('');
      return '<select class="status-select" data-order-id="' + order.id + '" aria-label="Статус заявки">' + opts + '</select>';
    }

    function renderFilesHtml(order) {
      if (!order.files || !order.files.length) return '<span style="color:var(--muted)">—</span>';
      return order.files
        .map((f) => {
          const size = f.size ? ' (' + fmtBytes(f.size) + ')' : '';
          const label = '📎 ' + esc(f.name || f.caption || 'Файл') + esc(size);
          if (order.telegram_url) {
            return '<a class="file-link" href="' + esc(order.telegram_url) + '" target="_blank" rel="noopener" title="Открыть сообщение с файлом в Telegram">' + label + ' ↗</a>';
          }
          return '<span class="file-link">' + label + '</span>';
        })
        .join('');
    }

    function renderTable() {
      const list = filteredOrders();
      if (!list.length) {
        elBody.innerHTML = '<tr><td colspan="6" class="empty">Заявок по текущему фильтру нет.</td></tr>';
        return;
      }

      elBody.innerHTML = list
        .map((o) => {
          const estHtml = o.estimate.total
            ? '<span class="sum-badge">' + esc(o.estimate.total) + '</span>' +
              (o.estimate.term ? '<div class="client-sub">' + esc(o.estimate.term) + '</div>' : '')
            : '<span style="color:var(--muted)">без расчёта</span>';

          const tagsHtml = (o.tags || [])
            .map((t) => '<button type="button" class="tag-btn" data-tag="' + esc(t) + '">' + esc(t) + '</button>')
            .join('');

          const tgBtn = o.telegram_url
            ? ' <a class="btn btn-sm" href="' + esc(o.telegram_url) + '" target="_blank" rel="noopener" title="Открыть в Telegram">TG ↗</a>'
            : '';

          return '<tr>' +
            '<th>' +
              '<div class="client-name">' + esc(o.client.name) + '</div>' +
              (o.client.company ? '<div class="client-sub">' + esc(o.client.company) + '</div>' : '') +
              '<div class="client-sub">' + fmtDate(o.created_at) + (o.country ? ' · ' + esc(o.country) : '') + '</div>' +
            '</th>' +
            '<td>' + renderStatusSelect(o) + '</td>' +
            '<td>' + estHtml + '</td>' +
            '<td>' + renderFilesHtml(o) + '</td>' +
            '<td>' + tagsHtml + '</td>' +
            '<td style="white-space:nowrap">' +
              '<button type="button" class="btn btn-sm btn-primary" data-open="' + o.id + '">Подробнее</button>' +
              tgBtn +
            '</td>' +
          '</tr>';
        })
        .join('');

      elBody.querySelectorAll('.status-select').forEach((sel) => {
        sel.addEventListener('change', () => updateStatus(Number(sel.dataset.orderId), sel.value, sel));
      });
      elBody.querySelectorAll('[data-open]').forEach((btn) => {
        btn.addEventListener('click', () => openOrderModal(Number(btn.dataset.open)));
      });
      elBody.querySelectorAll('.tag-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          searchQuery = btn.dataset.tag;
          elSearch.value = searchQuery;
          renderTable();
        });
      });
    }

    function openOrderModal(orderId) {
      const o = orders.find((x) => x.id === orderId);
      if (!o) return;
      activeOrderId = orderId;

      const st = STATUS_MAP[o.status] || STATUSES[0];
      elDialogTitle.textContent = '#' + o.id + ' · ' + o.client.name + ' (' + st.icon + ' ' + st.label + ')';

      const rows = [
        ['Клиент', '<b>' + esc(o.client.name) + '</b>'],
        o.client.company ? ['Компания', esc(o.client.company)] : null,
        ['Email', '<a href="mailto:' + esc(o.client.email) + '">' + esc(o.client.email) + '</a>'],
        o.client.phone ? ['Контакт', esc(o.client.phone)] : null,
        ['Язык / IP', esc([o.client.language, o.country].filter(Boolean).join(' · ') || '—')],
        o.estimate.cardCode ? ['Визитка', '<code>' + esc(o.estimate.cardCode) + '</code>'] : null,
        ['Создана', fmtDate(o.created_at)],
      ].filter(Boolean);

      const estRows = (o.estimate.rows || [])
        .map(([k, v]) => '<tr><th>' + esc(k) + '</th><td>' + esc(v) + '</td></tr>')
        .join('');

      const histHtml = (o.history || [])
        .map((h) => {
          const hs = STATUS_MAP[h.status] || { icon: '•', label: h.status };
          const by = h.by ? ' · ' + esc(h.by) : '';
          return '<li><b>' + hs.icon + ' ' + esc(hs.label) + '</b> — ' + fmtDate(h.at) + by + '</li>';
        })
        .join('');

      elDialogBody.innerHTML =
        '<div class="dlg-section">' +
          '<h2>Статус проекта</h2>' +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' +
            renderStatusSelect(o) +
            (o.telegram_url ? '<a class="btn btn-sm" href="' + esc(o.telegram_url) + '" target="_blank" rel="noopener">Открыть в Telegram ↗</a>' : '') +
          '</div>' +
        '</div>' +
        '<div class="dlg-section">' +
          '<h2>Клиент</h2>' +
          '<table class="kv-table">' + rows.map(([k, v]) => '<tr><th>' + esc(k) + '</th><td>' + v + '</td></tr>').join('') + '</table>' +
        '</div>' +
        (o.estimate.total
          ? '<div class="dlg-section">' +
              '<h2>Расчёт · ' + esc(o.estimate.total) + '</h2>' +
              (estRows ? '<table class="kv-table">' + estRows + '</table>' : '') +
            '</div>'
          : '') +
        '<div class="dlg-section">' +
          '<h2>Задача</h2>' +
          '<div class="task-box">' + esc(o.client.message) + '</div>' +
        '</div>' +
        '<div class="dlg-section">' +
          '<h2>Вложения (открываются в Telegram)</h2>' +
          '<div>' + renderFilesHtml(o) + '</div>' +
        '</div>' +
        '<div class="dlg-section">' +
          '<h2>История статусов</h2>' +
          '<ul class="history-list">' + histHtml + '</ul>' +
        '</div>';

      elDialogBody.querySelector('.status-select')?.addEventListener('change', (ev) => {
        updateStatus(o.id, ev.target.value, ev.target);
      });

      if (!elDialog.open) {
        elDialog.showModal();
        if (tgApp && tgApp.BackButton) {
          tgApp.BackButton.show();
        }
        tgApp?.HapticFeedback?.impactOccurred('light');
      }
    }

    async function updateStatus(orderId, newStatus, selectEl) {
      if (selectEl) selectEl.disabled = true;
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
        renderPills();
        renderTable();
        if (elDialog.open && activeOrderId === orderId) openOrderModal(orderId);

        const st = STATUS_MAP[newStatus];
        const warn = data.telegram_synced === false ? ' (в Telegram не обновилось)' : '';
        tgApp?.HapticFeedback?.notificationOccurred('success');
        showToast('Статус обновлён: ' + (st ? st.icon + ' ' + st.label : newStatus) + warn);
      } catch (err) {
        tgApp?.HapticFeedback?.notificationOccurred('error');
        showToast('Ошибка: ' + err.message);
        renderTable();
      } finally {
        if (selectEl) selectEl.disabled = false;
      }
    }

    async function loadOrders() {
      try {
        const res = await fetch('/admin/api/orders', { cache: 'no-store', headers: apiHeaders() });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'HTTP ' + res.status);
        orders = data.orders || [];
        renderPills();
        renderTable();
      } catch (err) {
        elBody.innerHTML = '<tr><td colspan="6" class="empty">Ошибка загрузки: ' + esc(err.message) + '</td></tr>';
      }
    }

    // Light-dismiss fallback for browsers without closedby (Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, d) => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let downOutside = false;
      elDialog.addEventListener('pointerdown', (e) => { downOutside = outside(e, elDialog); });
      elDialog.addEventListener('pointerup', (e) => { if (downOutside && outside(e, elDialog)) elDialog.close(); });
    }
    if (tgApp && tgApp.BackButton) {
      tgApp.BackButton.onClick(() => { if (elDialog.open) elDialog.close(); });
    }
    elDialog.addEventListener('close', () => {
      elDialog.returnValue = '';
      activeOrderId = null;
      if (tgApp && tgApp.BackButton) tgApp.BackButton.hide();
    });

    elSearch.addEventListener('input', () => { searchQuery = elSearch.value; renderTable(); });
    document.getElementById('refreshBtn').addEventListener('click', loadOrders);

    loadOrders();
  </script>
</body>
</html>`;
}
