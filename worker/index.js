/*
 * Приём заявок с сайта ttx.dev и отправка в Telegram в формате Rich Message (Bot API 10.1+).
 *
 * Маршруты:
 *   POST /             приём формы с сайта, отправка sendRichMessage с вложениями и сохранение в D1
 *   POST /tg-webhook   обработка callback_query от кнопок статусов проекта (обновляет D1 и сообщение)
 *   /robots.txt, /sitemap.xml и главная с ?lang=   SEO, см. seo.js
 *
 * Настройки (wrangler.toml и секреты):
 *   BOT_TOKEN        секрет, токен бота от @BotFather
 *   CHAT_ID          секрет, куда слать заявки (ваш id или id группы)
 *   WEBHOOK_SECRET   секрет (необязательный, рекомендуется), заголовок X-Telegram-Bot-Api-Secret-Token
 *   ALLOWED_ORIGINS  адреса сайта через запятую, с которых принимаем заявки
 *   MAX_FILE_MB      лимит одного файла, по умолчанию 10
 *   CANONICAL_HOST   основной домен сайта (ttxdev.kz); GET/HEAD-запросы на *.workers.dev и www получают 301 на него
 *   LIMITER          привязка Rate Limiting: не больше 5 заявок в минуту с одного IP
 *   DB               привязка Cloudflare D1 (ttxdev-db) для хранения заявок и статусов
 */

import { renderAdminHtml, renderLoginHtml } from './admin.js';
import { handleRobots, handleSitemap, handleHome } from './seo.js';
import { findService, handleService } from './services.js';

const LIMITS = { name: 120, company: 160, email: 160, phone: 80, message: 5000, estimate: 1000, language: 40 };
const FILE_FIELDS = { attachment: 'ТЗ от клиента', kp_attachment: 'Расчёт из калькулятора' };
const EXPANDABLE_MSG_LEN = 350;
const EXPANDABLE_MSG_LINES = 6;

const STATUSES = [
  { id: 'new', icon: '🆕', label: 'Новый', tag: '#новый' },
  { id: 'estimate', icon: '🧮', label: 'Оценка', tag: '#оценка' },
  { id: 'negotiate', icon: '🤝', label: 'Переговоры', tag: '#переговоры' },
  { id: 'contract', icon: '📄', label: 'Заключение', tag: '#заключение' },
  { id: 'mvp', icon: '🚀', label: 'MVP', tag: '#mvp' },
  { id: 'dev', icon: '⚙️', label: 'Разработка', tag: '#разработка' },
  { id: 'warranty', icon: '🛡', label: 'На гарантии', tag: '#нагарантии' },
  { id: 'done', icon: '✅', label: 'Завершено', tag: '#завершено' },
];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const redirect = canonicalRedirect(request, env, url);
    if (redirect) return redirect;
    if (url.pathname === '/api/brief') {
      return handleBrief(request, env, url);
    }
    if (url.pathname === '/api/scores' || url.pathname === '/scores') {
      return handleScores(request, env, url);
    }
    if (url.pathname === '/tg-webhook') {
      return handleWebhook(request, env);
    }
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
      return handleAdmin(request, env, url);
    }
    if (url.pathname === '/robots.txt') return handleRobots();
    if (url.pathname === '/sitemap.xml') return handleSitemap();
    const legacy = legacyRedirect(request, url);
    if (legacy) return legacy;
    if (url.pathname.startsWith('/services/') && (request.method === 'GET' || request.method === 'HEAD')) {
      const svc = findService(url.pathname);
      if (svc) return handleService(request, env, url, svc);
    }
    if ((url.pathname === '/' || url.pathname === '/index.html') && env.ASSETS && request.method === 'GET') {
      return handleHome(request, env, url);
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : json({ ok: false, error: 'not_found' }, 404, {});
  },
};

/* ---------- Переезд с *.workers.dev и www на основной домен ---------- */

// Workers.dev не является зоной аккаунта, поэтому Redirect Rules на него не действуют.
// POST (заявки, webhook Telegram, вход в админку) не трогаем: 301 теряет тело запроса.
function canonicalRedirect(request, env, url) {
  const host = String(env.CANONICAL_HOST || '').trim();
  if (!host || !(url.hostname.endsWith('.workers.dev') || url.hostname === `www.${host}`)) return null;
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  return new Response(null, {
    status: 301,
    headers: { Location: `https://${host}${url.pathname}${url.search}`, 'Cache-Control': 'public, max-age=3600' },
  });
}

/* ---------- Старые адреса и дубли с косой чертой ---------- */

// about/pricing/projects.html были отдельными страницами, теперь это разделы главной.
// Раньше они отдавали HTML с noindex и JS-переходом, и Google записывал их в «запрещено noindex».
// Настоящий 301 он понимает как переезд и переносит вес на главную.
const LEGACY_PAGES = { about: 'about', pricing: 'pricing', projects: 'projects' };

function legacyRedirect(request, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const page = url.pathname.match(/^\/(about|pricing|projects)(?:\.html|\/)?$/);
  if (page) return redirect301(`/${url.search}#${LEGACY_PAGES[page[1]]}`);
  // /services/crm/ и /services/crm отдавали одну страницу
  const svc = url.pathname.match(/^(\/services\/[a-z0-9-]+)\/$/);
  if (svc) return redirect301(svc[1] + url.search);
  return null;
}

function redirect301(location) {
  return new Response(null, { status: 301, headers: { Location: location, 'Cache-Control': 'public, max-age=86400' } });
}

/* ---------- Приём заявки с сайта (/api/brief) ---------- */

async function handleBrief(request, env, url) {
  const origin = request.headers.get('Origin') || '';
  const sameOrigin = origin === url.origin || (!origin && request.headers.get('Sec-Fetch-Site') === 'same-origin');
  const allowed = sameOrigin || allowedOrigin(origin, env);
  const cors = allowed && origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: allowed ? 204 : 403,
      headers: { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' },
    });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, cors);
  if (!allowed) return json({ ok: false, error: 'origin' }, 403, cors);

  if (env.LIMITER) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.LIMITER.limit({ key: ip });
    if (!success) return json({ ok: false, error: 'rate' }, 429, cors);
  }

  if (!env.BOT_TOKEN || !env.CHAT_ID) return json({ ok: false, error: 'config' }, 500, cors);

  let form;
  try {
    form = await request.formData();
  } catch (e) {
    return json({ ok: false, error: 'form' }, 400, cors);
  }

  // Ловушка для ботов: живой человек это поле не видит и не заполняет.
  if (str(form.get('_honey'))) return json({ ok: true }, 200, cors);

  const f = {};
  for (const key of Object.keys(LIMITS)) f[key] = str(form.get(key)).slice(0, LIMITS[key]);
  if (!f.name || !f.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
    return json({ ok: false, error: 'fields' }, 400, cors);
  }

  const maxBytes = (Number(env.MAX_FILE_MB) || 10) * 1024 * 1024;
  const est = parseEstimate(f.estimate);
  const uploaded = [];
  for (const field of Object.keys(FILE_FIELDS)) {
    const file = form.get(field);
    if (!file || typeof file === 'string' || !file.size) continue;
    if (file.size > maxBytes) return json({ ok: false, error: 'file' }, 413, cors);
    const id = field;
    uploaded.push({
      id,
      field,
      file,
      name: file.name || 'file',
      size: file.size,
      caption: buildFileCaption(field, est),
      mediaRef: 'attach://' + id,
    });
  }

  const now = Math.floor(Date.now() / 1000);
  const attr = parseAttribution(form.get('attribution'));
  const payload = { f, country: (request.cf && request.cf.country) || '', createdAt: now };
  if (attr) payload.attr = attr;
  const history = [{ status: 'new', at: now }];
  const richMessage = buildRichMessage({
    payload,
    status: 'new',
    history,
    files: uploaded,
    hasDb: Boolean(env.DB),
  });

  const tg = telegram(env);
  let sent;
  try {
    if (uploaded.length) {
      const body = new FormData();
      body.append('chat_id', String(env.CHAT_ID));
      body.append('rich_message', JSON.stringify(richMessage));
      for (const item of uploaded) {
        body.append(item.id, item.file, item.name);
      }
      sent = await tg('sendRichMessage', body);
    } else {
      sent = await tg('sendRichMessage', {
        chat_id: String(env.CHAT_ID),
        rich_message: richMessage,
      });
    }
  } catch (e) {
    console.error('sendRichMessage', e.message);
    return json({ ok: false, error: 'telegram' }, 502, cors);
  }

  // Сохраняем заявку и file_id вложений в D1, чтобы кнопки статусов могли перерисовывать карточку.
  if (env.DB && sent && sent.message_id) {
    const fileIds = extractDocumentFileIds(sent.rich_message && sent.rich_message.blocks);
    const savedFiles = uploaded.map((item, idx) => ({
      id: item.id,
      field: item.field,
      name: item.name,
      size: item.size,
      caption: item.caption,
      file_id: fileIds[idx] || '',
    }));

    try {
      await env.DB.prepare(
        `INSERT INTO orders (chat_id, message_id, status, payload_json, files_json, history_json, created_at, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
      )
        .bind(
          String(sent.chat ? sent.chat.id : env.CHAT_ID),
          Number(sent.message_id),
          'new',
          JSON.stringify(payload),
          JSON.stringify(savedFiles),
          JSON.stringify(history),
          now,
          now
        )
        .run();
    } catch (e) {
      console.error('d1.insert', e.message);
    }
  }

  return json({ ok: true }, 200, cors);
}

/* ---------- Webhook Telegram для кнопок статусов ---------- */

async function handleWebhook(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, {});

  if (env.WEBHOOK_SECRET) {
    const token = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
    if (token !== env.WEBHOOK_SECRET) return json({ ok: false, error: 'unauthorized' }, 403, {});
  }

  if (!env.BOT_TOKEN || !env.DB) return json({ ok: false, error: 'config' }, 500, {});

  let update;
  try {
    update = await request.json();
  } catch (e) {
    return json({ ok: false, error: 'json' }, 400, {});
  }

  // Текстовые команды боту: подтверждение входа и /admin
  const msg = update && update.message;
  if (msg && msg.chat && typeof msg.text === 'string') {
    const text = msg.text.trim();
    const fromId = msg.from ? String(msg.from.id) : '';
    const fromName = msg.from ? [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ') : '';
    const tg = telegram(env);

    const loginMatch = text.match(/^\/start\s+login_([a-f0-9]{16,64})$/i);
    if (loginMatch) {
      if (!isAllowedAdmin(fromId, env)) {
        await tg('sendMessage', { chat_id: String(msg.chat.id), text: '⛔ Нет доступа к админке.' }).catch(() => {});
        return json({ ok: true }, 200, {});
      }
      const token = loginMatch[1].toLowerCase();
      const now = Math.floor(Date.now() / 1000);
      const existing = await env.DB.prepare(
        "SELECT token FROM auth_tokens WHERE token = ?1 AND kind = 'poll' AND expires_at > ?2"
      )
        .bind(token, now)
        .first();
      if (!existing) {
        await tg('sendMessage', {
          chat_id: String(msg.chat.id),
          text: '⌛ Запрос на вход устарел. Нажми «Войти через Telegram» в браузере ещё раз.',
        }).catch(() => {});
        return json({ ok: true }, 200, {});
      }
      await env.DB.prepare('UPDATE auth_tokens SET approved = 1, tg_user_id = ?1, tg_name = ?2 WHERE token = ?3')
        .bind(fromId, fromName || 'Admin', token)
        .run();
      await tg('sendMessage', {
        chat_id: String(msg.chat.id),
        text: '✅ Вход в админку подтверждён! Возвращайся в браузер.',
      }).catch(() => {});
      return json({ ok: true }, 200, {});
    }

    if (/^\/admin(?:@\w+)?$/.test(text)) {
      if (!isAllowedAdmin(fromId, env)) {
        await tg('sendMessage', { chat_id: String(msg.chat.id), text: '⛔ Нет доступа к админке.' }).catch(() => {});
        return json({ ok: true }, 200, {});
      }
      const token = randomHex(24);
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare('DELETE FROM auth_tokens WHERE expires_at <= ?1').bind(now).run().catch(() => {});
      await env.DB.prepare(
        "INSERT INTO auth_tokens (token, kind, tg_user_id, tg_name, approved, expires_at) VALUES (?1, 'magic', ?2, ?3, 1, ?4)"
      )
        .bind(token, fromId, fromName || 'Admin', now + 300)
        .run();
      const magicUrl = new URL('/admin/auth/magic?token=' + token, request.url).toString();
      const adminUrl = new URL('/admin', request.url).toString();
      const buttons = [];
      if (msg.chat.type === 'private') {
        buttons.push([{ text: '📱 Открыть Mini App', web_app: { url: adminUrl } }]);
      }
      buttons.push([{ text: '🌐 Открыть в браузере (5 мин)', url: magicUrl }]);
      await tg('sendMessage', {
        chat_id: String(msg.chat.id),
        text: '🔑 Вход в админку заявок:',
        reply_markup: { inline_keyboard: buttons },
      }).catch(() => {});
      return json({ ok: true }, 200, {});
    }
  }

  const cq = update && update.callback_query;
  if (!cq || !cq.message || !cq.data || !cq.data.startsWith('st:')) {
    return json({ ok: true }, 200, {});
  }

  const tg = telegram(env);
  const chatId = String(cq.message.chat.id);
  const messageId = Number(cq.message.message_id);

  // Реагируем только на нажатия в целевом чате заявок.
  if (env.CHAT_ID && chatId !== String(env.CHAT_ID)) {
    await tg('answerCallbackQuery', { callback_query_id: cq.id, text: 'Нет доступа', show_alert: true }).catch(() => {});
    return json({ ok: true }, 200, {});
  }

  const row = await env.DB.prepare(
    'SELECT status, payload_json, files_json, history_json FROM orders WHERE chat_id = ?1 AND message_id = ?2'
  )
    .bind(chatId, messageId)
    .first();

  if (!row) {
    await tg('answerCallbackQuery', {
      callback_query_id: cq.id,
      text: 'Заявка не найдена в базе',
      show_alert: true,
    }).catch(() => {});
    return json({ ok: true }, 200, {});
  }

  const curIdx = Math.max(0, STATUSES.findIndex((s) => s.id === row.status));
  const action = cq.data.slice(3);
  let nextIdx = curIdx;
  if (action === 'next') nextIdx = Math.min(STATUSES.length - 1, curIdx + 1);
  else if (action === 'prev') nextIdx = Math.max(0, curIdx - 1);
  else {
    const exact = STATUSES.findIndex((s) => s.id === action);
    if (exact !== -1) nextIdx = exact;
  }

  if (nextIdx === curIdx) {
    await tg('answerCallbackQuery', { callback_query_id: cq.id }).catch(() => {});
    return json({ ok: true }, 200, {});
  }

  const nextStatus = STATUSES[nextIdx];
  const now = Math.floor(Date.now() / 1000);
  const payload = JSON.parse(row.payload_json);
  const savedFiles = JSON.parse(row.files_json || '[]');
  const history = JSON.parse(row.history_json || '[]');
  const actor = cq.from ? [cq.from.first_name, cq.from.last_name].filter(Boolean).join(' ') : '';
  history.push({ status: nextStatus.id, at: now, ...(actor ? { by: actor } : {}) });

  const filesForEdit = savedFiles
    .filter((item) => item.file_id)
    .map((item) => ({ ...item, mediaRef: item.file_id }));

  const richMessage = buildRichMessage({
    payload,
    status: nextStatus.id,
    history,
    files: filesForEdit,
    hasDb: true,
  });

  try {
    await tg('editMessageText', {
      chat_id: chatId,
      message_id: messageId,
      rich_message: richMessage,
    });
    await env.DB.prepare(
      'UPDATE orders SET status = ?1, history_json = ?2, updated_at = ?3 WHERE chat_id = ?4 AND message_id = ?5'
    )
      .bind(nextStatus.id, JSON.stringify(history), now, chatId, messageId)
      .run();
    await tg('answerCallbackQuery', {
      callback_query_id: cq.id,
      text: nextStatus.icon + ' ' + nextStatus.label,
    }).catch(() => {});
  } catch (e) {
    console.error('editMessageText', e.message);
    await tg('answerCallbackQuery', {
      callback_query_id: cq.id,
      text: 'Не удалось обновить статус: ' + e.message.slice(0, 120),
      show_alert: true,
    }).catch(() => {});
  }

  return json({ ok: true }, 200, {});
}

/* ---------- Админка заявок (/admin) ---------- */

const ADMIN_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};
const SESSION_COOKIE = 'ttx_admin';
const SESSION_TTL_SEC = 30 * 24 * 60 * 60;

async function handleAdmin(request, env, url) {
  if (!env.BOT_TOKEN || !env.DB) {
    return new Response('Admin requires BOT_TOKEN and DB binding.', {
      status: 503,
      headers: { ...ADMIN_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const adminIds = allowedAdminIds(env);
  if (!adminIds.length) {
    return new Response('Admin access is not configured (set ADMIN_TG_IDS secret or use a private CHAT_ID).', {
      status: 503,
      headers: { ...ADMIN_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  // Публичные эндпоинты авторизации через Telegram
  if (url.pathname === '/admin/auth/start' && request.method === 'POST') {
    const botUsername = await getBotUsername(env);
    if (!botUsername) return json({ ok: false, error: 'bot_username_unavailable' }, 500, ADMIN_HEADERS);
    const token = randomHex(24);
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare('DELETE FROM auth_tokens WHERE expires_at <= ?1').bind(now).run().catch(() => {});
    await env.DB.prepare(
      "INSERT INTO auth_tokens (token, kind, approved, expires_at) VALUES (?1, 'poll', 0, ?2)"
    )
      .bind(token, now + 300)
      .run();
    return json(
      { ok: true, token, tg_url: `https://t.me/${botUsername}?start=login_${token}` },
      200,
      ADMIN_HEADERS
    );
  }

  if (url.pathname === '/admin/auth/poll' && request.method === 'GET') {
    const token = str(url.searchParams.get('token')).toLowerCase();
    if (!/^[a-f0-9]{16,64}$/.test(token)) return json({ ok: false, approved: false }, 400, ADMIN_HEADERS);
    const now = Math.floor(Date.now() / 1000);
    const row = await env.DB.prepare(
      "SELECT token, tg_user_id, tg_name, approved FROM auth_tokens WHERE token = ?1 AND kind = 'poll' AND expires_at > ?2"
    )
      .bind(token, now)
      .first();
    if (!row || !row.approved || !isAllowedAdmin(row.tg_user_id, env)) {
      return json({ ok: true, approved: false }, 200, ADMIN_HEADERS);
    }
    await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?1').bind(token).run().catch(() => {});
    const cookie = await makeSessionCookie({ uid: String(row.tg_user_id), name: row.tg_name || 'Admin' }, env, url);
    return json({ ok: true, approved: true }, 200, { ...ADMIN_HEADERS, 'Set-Cookie': cookie });
  }

  if (url.pathname === '/admin/auth/magic' && request.method === 'GET') {
    const token = str(url.searchParams.get('token')).toLowerCase();
    const now = Math.floor(Date.now() / 1000);
    const row = /^[a-f0-9]{16,64}$/.test(token)
      ? await env.DB.prepare(
          "SELECT token, tg_user_id, tg_name FROM auth_tokens WHERE token = ?1 AND kind = 'magic' AND approved = 1 AND expires_at > ?2"
        )
          .bind(token, now)
          .first()
      : null;

    if (!row || !isAllowedAdmin(row.tg_user_id, env)) {
      const botUsername = await getBotUsername(env);
      return new Response(
        renderLoginHtml({ botUsername, error: 'Ссылка для входа устарела или уже использована.' }),
        { status: 401, headers: { ...ADMIN_HEADERS, 'Content-Type': 'text/html; charset=utf-8' } }
      );
    }
    await env.DB.prepare('DELETE FROM auth_tokens WHERE token = ?1').bind(token).run().catch(() => {});
    const cookie = await makeSessionCookie({ uid: String(row.tg_user_id), name: row.tg_name || 'Admin' }, env, url);
    return new Response(null, {
      status: 302,
      headers: { ...ADMIN_HEADERS, 'Set-Cookie': cookie, Location: '/admin' },
    });
  }

  if (url.pathname === '/admin/auth/webapp' && request.method === 'POST') {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: 'json' }, 400, ADMIN_HEADERS);
    }
    const verified = await verifyTelegramWebAppInitData(body && body.initData, env);
    if (!verified) return json({ ok: false, error: 'unauthorized' }, 401, ADMIN_HEADERS);
    const cookie = await makeSessionCookie(verified, env, url);
    return json({ ok: true, user: verified }, 200, { ...ADMIN_HEADERS, 'Set-Cookie': cookie });
  }

  if (url.pathname === '/admin/auth/logout' && request.method === 'POST') {
    const clear = `${SESSION_COOKIE}=; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=0${url.protocol === 'https:' ? '; Secure' : ''}`;
    return new Response(null, {
      status: 302,
      headers: { ...ADMIN_HEADERS, 'Set-Cookie': clear, Location: '/admin' },
    });
  }

  // Проверка подписанной Telegram-сессии (cookie или заголовок X-Telegram-Init-Data для Mini App)
  let session = await verifySessionCookie(request, env);
  if (!session) {
    const initDataHeader = request.headers.get('X-Telegram-Init-Data');
    if (initDataHeader) {
      session = await verifyTelegramWebAppInitData(initDataHeader, env);
    }
  }
  if (!session) {
    if (url.pathname.startsWith('/admin/api/')) {
      return json({ ok: false, error: 'unauthorized' }, 401, ADMIN_HEADERS);
    }
    const botUsername = await getBotUsername(env);
    return new Response(renderLoginHtml({ botUsername }), {
      status: 200,
      headers: { ...ADMIN_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (url.pathname === '/admin' || url.pathname === '/admin/') {
    if (request.method !== 'GET') return json({ ok: false, error: 'method' }, 405, ADMIN_HEADERS);
    return new Response(renderAdminHtml(STATUSES, session), {
      status: 200,
      headers: { ...ADMIN_HEADERS, 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (url.pathname === '/admin/api/orders' && request.method === 'GET') {
    const { results } = await env.DB.prepare(
      'SELECT id, chat_id, message_id, status, payload_json, files_json, history_json, created_at, updated_at FROM orders ORDER BY created_at DESC LIMIT 200'
    ).all();
    const botId = getBotId(env);
    const orders = (results || []).map((row) => formatOrderForAdmin(row, botId));
    return json({ ok: true, orders }, 200, ADMIN_HEADERS);
  }

  if (url.pathname === '/admin/api/analytics' && request.method === 'GET') {
    const days = [7, 30, 90].includes(Number(url.searchParams.get('days'))) ? Number(url.searchParams.get('days')) : 30;
    const [leads, metrika] = await Promise.all([leadSourceStats(env, days), metrikaStats(env, days)]);
    return json({ ok: true, days, leads, metrika }, 200, ADMIN_HEADERS);
  }

  const deleteMatch = url.pathname.match(/^\/admin\/api\/orders\/(\d+)$/);
  if (deleteMatch && request.method === 'DELETE') {
    const orderId = Number(deleteMatch[1]);
    let body = {};
    try {
      body = await request.json();
    } catch {}
    const row = await env.DB.prepare('SELECT id, chat_id, message_id FROM orders WHERE id = ?1').bind(orderId).first();
    if (!row) return json({ ok: false, error: 'not_found' }, 404, ADMIN_HEADERS);

    // Сообщение в Telegram удаляем только по явной галочке; если бот не смог (например, сообщение старше 48 часов), заявку из базы всё равно удаляем.
    let telegramDeleted = false;
    if (body.telegram && env.BOT_TOKEN && row.chat_id && row.message_id) {
      try {
        await telegram(env)('deleteMessage', { chat_id: String(row.chat_id), message_id: Number(row.message_id) });
        telegramDeleted = true;
      } catch (e) {
        console.error('admin.deleteMessage', e.message);
      }
    }
    await env.DB.prepare('DELETE FROM orders WHERE id = ?1').bind(orderId).run();
    console.log('admin.delete', JSON.stringify({ id: orderId, by: session.name || '', telegram: telegramDeleted }));
    return json({ ok: true, telegram_deleted: telegramDeleted }, 200, ADMIN_HEADERS);
  }

  const statusMatch = url.pathname.match(/^\/admin\/api\/orders\/(\d+)\/status$/);
  if (statusMatch && request.method === 'POST') {
    const orderId = Number(statusMatch[1]);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ ok: false, error: 'json' }, 400, ADMIN_HEADERS);
    }

    const nextStatus = STATUSES.find((s) => s.id === body.status);
    if (!nextStatus) return json({ ok: false, error: 'invalid_status' }, 400, ADMIN_HEADERS);

    const row = await env.DB.prepare(
      'SELECT id, chat_id, message_id, status, payload_json, files_json, history_json, created_at, updated_at FROM orders WHERE id = ?1'
    )
      .bind(orderId)
      .first();
    if (!row) return json({ ok: false, error: 'not_found' }, 404, ADMIN_HEADERS);

    const now = Math.floor(Date.now() / 1000);
    const payload = JSON.parse(row.payload_json);
    const savedFiles = JSON.parse(row.files_json || '[]');
    const history = JSON.parse(row.history_json || '[]');
    if (row.status !== nextStatus.id) {
      history.push({ status: nextStatus.id, at: now, by: session.name || 'Админка' });
      await env.DB.prepare('UPDATE orders SET status = ?1, history_json = ?2, updated_at = ?3 WHERE id = ?4')
        .bind(nextStatus.id, JSON.stringify(history), now, orderId)
        .run();
    }

    let telegramSynced = false;
    if (env.BOT_TOKEN && row.chat_id && row.message_id) {
      const filesForEdit = savedFiles
        .filter((item) => item.file_id)
        .map((item) => ({ ...item, mediaRef: item.file_id }));
      const richMessage = buildRichMessage({
        payload,
        status: nextStatus.id,
        history,
        files: filesForEdit,
        hasDb: true,
      });
      try {
        await telegram(env)('editMessageText', {
          chat_id: String(row.chat_id),
          message_id: Number(row.message_id),
          rich_message: richMessage,
        });
        telegramSynced = true;
      } catch (e) {
        console.error('admin.editMessageText', e.message);
      }
    }

    const updatedRow = {
      ...row,
      status: nextStatus.id,
      history_json: JSON.stringify(history),
      updated_at: now,
    };
    const botId = getBotId(env);
    return json(
      { ok: true, telegram_synced: telegramSynced, order: formatOrderForAdmin(updatedRow, botId) },
      200,
      ADMIN_HEADERS
    );
  }

  return json({ ok: false, error: 'not_found' }, 404, ADMIN_HEADERS);
}

/* ---------- Сводка для админки: заявки по источникам и Яндекс Метрика ---------- */

const METRIKA_COUNTER_DEFAULT = '114999504';

// Короткое имя источника заявки для группировки: utm_source, рекламный клик, домен referrer или «прямой заход».
function leadSourceName(attr) {
  const t = attr && (attr.first || attr.last);
  if (!t) return 'нет данных (до подключения меток)';
  if (t.utm_source) return t.utm_source + (t.utm_medium ? ' / ' + t.utm_medium : '');
  if (t.yclid) return 'Яндекс Директ';
  if (t.gclid) return 'Google Ads';
  if (t.fbclid) return 'Facebook/Instagram';
  if (t.referrer) {
    try {
      return new URL(t.referrer).hostname.replace(/^www\./, '');
    } catch {
      return t.referrer;
    }
  }
  return 'прямой заход';
}

// Дата в часовом поясе Казахстана (UTC+5), YYYY-MM-DD
function kzDate(unixSec) {
  return new Date((unixSec + 5 * 3600) * 1000).toISOString().slice(0, 10);
}

async function leadSourceStats(env, days) {
  const since = Math.floor(Date.now() / 1000) - days * 86400;
  const { results } = await env.DB.prepare('SELECT payload_json, created_at FROM orders WHERE created_at >= ?1').bind(since).all();
  const sources = new Map();
  const campaigns = new Map();
  const byDay = new Map();
  for (const row of results || []) {
    let payload = {};
    try {
      payload = JSON.parse(row.payload_json);
    } catch {}
    const name = leadSourceName(payload.attr);
    sources.set(name, (sources.get(name) || 0) + 1);
    const t = payload.attr && (payload.attr.first || payload.attr.last);
    if (t && (t.utm_source || t.utm_campaign)) {
      const key = [t.utm_source || '', t.utm_medium || '', t.utm_campaign || ''].join('\u0001');
      campaigns.set(key, (campaigns.get(key) || 0) + 1);
    }
    const d = kzDate(Number(row.created_at));
    byDay.set(d, (byDay.get(d) || 0) + 1);
  }
  const sorted = (m) => [...m.entries()].sort((x, y) => y[1] - x[1]);
  return {
    total: (results || []).length,
    sources: sorted(sources),
    campaigns: sorted(campaigns).map(([k, n]) => [...k.split('\u0001'), n]),
    byDay: [...byDay.entries()].sort(),
  };
}

// Reporting API Метрики. Нужен OAuth-токен с правом metrika:read в секрете METRIKA_TOKEN.
async function metrikaStats(env, days) {
  const counter = String(env.METRIKA_COUNTER || METRIKA_COUNTER_DEFAULT);
  if (!env.METRIKA_TOKEN) return { ok: false, error: 'no_token', counter };
  const query = async (dimensions, metrics, extra) => {
    const q = new URLSearchParams({
      ids: counter,
      metrics,
      dimensions,
      date1: days - 1 + 'daysAgo',
      date2: 'today',
      lang: 'ru',
      ...extra,
    });
    const res = await fetch('https://api-metrika.yandex.net/stat/v1/data?' + q, {
      headers: { Authorization: 'OAuth ' + env.METRIKA_TOKEN },
    });
    if (!res.ok) {
      const err = new Error((await res.text()).slice(0, 300));
      err.status = res.status;
      throw err;
    }
    return res.json();
  };
  const names = (data, n) => (data.data || []).map((r) => [...r.dimensions.slice(0, n).map((d) => d.name), r.metrics[0]]);
  try {
    const [daily, sources, utm, devices, geo] = await Promise.all([
      query('ym:s:date', 'ym:s:visits,ym:s:users,ym:s:pageviews,ym:s:avgVisitDurationSeconds,ym:s:bounceRate', { sort: 'ym:s:date', limit: '400' }),
      query('ym:s:lastTrafficSource', 'ym:s:visits', { sort: '-ym:s:visits', limit: '8' }),
      query('ym:s:UTMSource,ym:s:UTMMedium,ym:s:UTMCampaign', 'ym:s:visits', { sort: '-ym:s:visits', limit: '20' }),
      query('ym:s:deviceCategory', 'ym:s:visits', { sort: '-ym:s:visits', limit: '5' }),
      query('ym:s:regionCity', 'ym:s:visits', { sort: '-ym:s:visits', limit: '8' }),
    ]);
    const [visits, users, pageviews, avgDuration, bounceRate] = daily.totals || [];
    return {
      ok: true,
      counter,
      totals: { visits, users, pageviews, avgDuration, bounceRate },
      daily: (daily.data || []).map((r) => [r.dimensions[0].name, r.metrics[0], r.metrics[1]]),
      sources: names(sources, 1),
      utm: names(utm, 3).filter((r) => r[0] || r[1] || r[2]),
      devices: names(devices, 1),
      geo: names(geo, 1).filter((r) => r[0]),
    };
  } catch (e) {
    console.error('metrika', e.status || '', e.message);
    return { ok: false, error: e.status === 403 || e.status === 401 ? 'auth' : 'api', counter };
  }
}

/* ---------- Источник заявки: utm-метки, referrer, страница входа ---------- */

const ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'yclid', 'gclid', 'fbclid', 'referrer', 'landing'];

// Поле attribution приходит с сайта как JSON { first, last }; берём только известные ключи и режем длину.
function parseAttribution(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 4000) return null;
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  const clean = (t) => {
    if (!t || typeof t !== 'object') return null;
    const out = {};
    for (const k of ATTR_KEYS) {
      if (t[k] != null && t[k] !== '') out[k] = String(t[k]).slice(0, 300);
    }
    if (Number.isFinite(Number(t.at))) out.at = Math.floor(Number(t.at) / 1000);
    return Object.keys(out).length ? out : null;
  };
  const first = clean(data && data.first);
  const last = clean(data && data.last);
  if (!first && !last) return null;
  return { first, last };
}

function describeTouch(t) {
  if (!t) return '';
  const utm = [t.utm_source, t.utm_medium, t.utm_campaign].filter(Boolean).join(' / ');
  const parts = [];
  if (utm) parts.push(utm);
  if (t.utm_term) parts.push('term: ' + t.utm_term);
  if (t.utm_content) parts.push('content: ' + t.utm_content);
  if (t.yclid) parts.push('Яндекс Директ (yclid)');
  if (t.gclid) parts.push('Google Ads (gclid)');
  if (t.fbclid) parts.push('Facebook/Instagram (fbclid)');
  if (t.referrer) parts.push('с ' + t.referrer.replace(/^https?:\/\//, '').replace(/\/$/, ''));
  return parts.length ? parts.join(' · ') : 'прямой заход';
}

// Строки «название, значение» для Telegram и админки.
function attributionRows(attr) {
  if (!attr) return [];
  const rows = [];
  const first = describeTouch(attr.first);
  const last = describeTouch(attr.last);
  if (first) rows.push(['Откуда пришёл', first]);
  if (last && last !== first) rows.push(['Последний заход', last]);
  const landing = (attr.first && attr.first.landing) || '';
  if (landing) rows.push(['Страница входа', landing]);
  return rows;
}

function formatOrderForAdmin(row, botId) {
  const payload = JSON.parse(row.payload_json);
  const f = payload.f || {};
  const country = payload.country || '';
  const est = parseEstimate(f.estimate);
  const savedFiles = JSON.parse(row.files_json || '[]');
  const history = JSON.parse(row.history_json || '[]');
  const curStatus = STATUSES.find((s) => s.id === row.status) || STATUSES[0];

  return {
    id: row.id,
    chat_id: row.chat_id,
    message_id: row.message_id,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    country,
    client: f,
    attribution: attributionRows(payload.attr),
    estimate: est,
    // Файлы не хранятся и не отдаются — только метаданные и ссылка на сообщение в Telegram
    files: savedFiles.map(({ field, name, size, caption }) => ({ field, name, size, caption })),
    history,
    tags: buildHashtags({ f, country, est, files: savedFiles, status: curStatus }),
    telegram_url: buildTelegramMessageUrl(row.chat_id, row.message_id, botId),
  };
}

function getBotId(env) {
  const m = String(env.BOT_TOKEN || '').match(/^(\d+):/);
  return m ? m[1] : '';
}

let cachedBotUsername = null;
async function getBotUsername(env) {
  if (env.BOT_USERNAME) return String(env.BOT_USERNAME).replace(/^@/, '');
  if (cachedBotUsername !== null) return cachedBotUsername;
  if (!env.BOT_TOKEN) return '';
  try {
    const me = await telegram(env)('getMe', {});
    cachedBotUsername = (me && me.username) || '';
  } catch {
    cachedBotUsername = '';
  }
  return cachedBotUsername;
}

function buildTelegramMessageUrl(chatId, messageId, botId) {
  const cid = String(chatId || '');
  const mid = Number(messageId);
  if (!cid || !mid) return '';
  // Супергруппа или канал (-100xxxxxxxxxx) -> прямая веб-ссылка на сообщение
  if (cid.startsWith('-100') && cid.length > 4) {
    return `https://t.me/c/${cid.slice(4)}/${mid}`;
  }
  // Личный чат с ботом -> прямой deep-link без отправки /start в чат
  if (botId) {
    return `tg://openmessage?user_id=${botId}&message_id=${mid}`;
  }
  return '';
}

function allowedAdminIds(env) {
  if (env.ADMIN_TG_IDS) {
    return String(env.ADMIN_TG_IDS)
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s));
  }
  const cid = String(env.CHAT_ID || '').trim();
  return /^\d+$/.test(cid) ? [cid] : [];
}

function isAllowedAdmin(userId, env) {
  return Boolean(userId) && allowedAdminIds(env).includes(String(userId));
}

function randomHex(bytes) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function toBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacSign(secret, data) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

async function makeSessionCookie({ uid, name }, env, url) {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const payloadB64 = toBase64Url(new TextEncoder().encode(JSON.stringify({ uid, name, exp })));
  const sig = await hmacSign(env.BOT_TOKEN + ':ttx-admin-session', payloadB64);
  const secure = url.protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${payloadB64}.${sig}; Path=/admin; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${secure}`;
}

async function verifySessionCookie(request, env) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  if (!match) return null;
  const parts = match[1].split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = await hmacSign(env.BOT_TOKEN + ':ttx-admin-session', payloadB64);
  if (!(await safeEqual(sig, expected))) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (!data || !data.uid || data.exp <= Math.floor(Date.now() / 1000)) return null;
    if (!isAllowedAdmin(data.uid, env)) return null;
    return { uid: String(data.uid), name: String(data.name || 'Admin') };
  } catch {
    return null;
  }
}

async function verifyTelegramWebAppInitData(initData, env) {
  if (!initData || typeof initData !== 'string' || !env.BOT_TOKEN) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;

  const authDate = Number(params.get('auth_date'));
  const now = Math.floor(Date.now() / 1000);
  if (!authDate || Math.abs(now - authDate) > 86400) return null;

  const pairs = [];
  for (const [k, v] of params.entries()) {
    if (k !== 'hash') pairs.push(`${k}=${v}`);
  }
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const enc = new TextEncoder();
  const secretKey = await crypto.subtle.importKey(
    'raw',
    enc.encode('WebAppData'),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const botKeyBytes = await crypto.subtle.sign('HMAC', secretKey, enc.encode(env.BOT_TOKEN));
  const checkKey = await crypto.subtle.importKey(
    'raw',
    botKeyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', checkKey, enc.encode(dataCheckString));
  const computedHex = Array.from(new Uint8Array(sigBuf), (b) => b.toString(16).padStart(2, '0')).join('');

  if (!(await safeEqual(computedHex, hash.toLowerCase()))) return null;

  let user;
  try {
    user = JSON.parse(params.get('user') || '{}');
  } catch {
    return null;
  }
  if (!user || !user.id || !isAllowedAdmin(user.id, env)) return null;
  const name = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || 'Admin';
  return { uid: String(user.id), name };
}

async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b))),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

/* ---------- Генерация Telegram Rich HTML ---------- */

function buildRichMessage({ payload, status, history, files, hasDb }) {
  const { f, country, createdAt } = payload;
  const est = parseEstimate(f.estimate);
  const contact = parseContact(f.phone);
  const statusIdx = Math.max(0, STATUSES.findIndex((s) => s.id === status));
  const curStatus = STATUSES[statusIdx];

  const blocks = [];
  blocks.push('<h2>📩 Новая заявка · <a href="https://ttx.dev">ttx.dev</a></h2>');

  // Таблица клиента
  const clientRows = [];
  if (hasDb) {
    clientRows.push(
      `<tr><th>Статус</th><td><mark><b>${curStatus.icon} ${escapeHtml(curStatus.label)}</b></mark> (${statusIdx + 1}/${STATUSES.length})</td></tr>`
    );
  }
  clientRows.push(`<tr><th>Клиент</th><td><b>${escapeHtml(f.name)}</b></td></tr>`);
  if (f.company) clientRows.push(`<tr><th>Компания</th><td>${escapeHtml(f.company)}</td></tr>`);
  clientRows.push(`<tr><th>Email</th><td><a href="mailto:${escapeAttr(f.email)}">${escapeHtml(f.email)}</a></td></tr>`);
  if (f.phone) {
    let contactHtml = escapeHtml(f.phone);
    if (contact.type === 'telegram') {
      contactHtml = `<a href="${escapeAttr(contact.tgUrl)}">@${escapeHtml(contact.handle)}</a>`;
    } else if (contact.type === 'phone') {
      contactHtml = `<a href="tel:+${escapeAttr(contact.digits)}">${escapeHtml(f.phone)}</a>`;
    }
    clientRows.push(`<tr><th>Контакт</th><td>${contactHtml}</td></tr>`);
  }

  const meta = [];
  if (f.language) meta.push('🌐 ' + escapeHtml(f.language));
  if (country) {
    const flag = countryFlag(country);
    meta.push((flag ? flag + ' ' : '🌍 ') + escapeHtml(country));
  }
  if (meta.length) clientRows.push(`<tr><th>Источник</th><td>${meta.join(' · ')}</td></tr>`);
  if (est.cardCode) clientRows.push(`<tr><th>Визитка</th><td><code>${escapeHtml(est.cardCode)}</code></td></tr>`);
  for (const [k, v] of attributionRows(payload.attr)) {
    clientRows.push(`<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`);
  }

  blocks.push(`<table bordered striped compact>${clientRows.join('')}</table>`);

  // Сворачиваемый чеклист этапов проекта
  if (hasDb) {
    const items = STATUSES.map((s, i) => {
      const checked = i <= statusIdx ? ' checked' : '';
      const label = i === statusIdx ? `<b>${escapeHtml(s.label)}</b>` : escapeHtml(s.label);
      return `<li><input type="checkbox"${checked}>${label}</li>`;
    }).join('');
    blocks.push(`<details><summary>Этапы проекта (${statusIdx + 1}/${STATUSES.length})</summary><ul>${items}</ul></details>`);
  }

  // Блок расчёта
  if (est.total) {
    blocks.push('<h3>🧮 Предварительный расчёт</h3>');
    const summaryLine =
      `<p><mark><b>${escapeHtml(est.total)}</b></mark>` +
      (est.term ? ` · срок: ${escapeHtml(est.term)}` : '') +
      '</p>';
    blocks.push(summaryLine);
    if (est.rows.length) {
      const rowsHtml = est.rows
        .map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
        .join('');
      blocks.push(`<details><summary>Параметры расчёта</summary><table bordered striped compact>${rowsHtml}</table></details>`);
    }
  } else if (est.skipped) {
    blocks.push('<h3>🧮 Предварительный расчёт</h3>');
    blocks.push('<p><i>Расчёт не приложен</i></p>');
  }

  // Блок задачи
  blocks.push('<h3>📝 Задача</h3>');
  const isExpandable =
    f.message.length > EXPANDABLE_MSG_LEN || f.message.split('\n').length > EXPANDABLE_MSG_LINES;
  const quoteTag = isExpandable ? '<blockquote expandable>' : '<blockquote>';
  blocks.push(quoteTag + escapeHtml(f.message) + '</blockquote>');

  // Встроенные документы (<tg-document>)
  const media = [];
  const docBlocks = [];
  for (const item of files) {
    if (!item.mediaRef) continue;
    media.push({
      id: item.id,
      media: { type: 'document', media: item.mediaRef },
    });
    docBlocks.push(
      `<figure><tg-document src="tg://document?id=${escapeAttr(item.id)}"></tg-document>` +
        `<figcaption>${escapeHtml(item.caption)}</figcaption></figure>`
    );
  }
  if (docBlocks.length) {
    blocks.push('<h3>📎 Вложения</h3>');
    blocks.push(docBlocks.join(''));
  }

  blocks.push('<hr/>');

  // Кнопки переключения статуса
  if (hasDb) {
    const statusBtns = [];
    if (statusIdx > 0) {
      statusBtns.push(
        `<tg-button type="callback_data" data="st:prev">⬅️ ${escapeHtml(STATUSES[statusIdx - 1].label)}</tg-button>`
      );
    }
    if (statusIdx < STATUSES.length - 1) {
      const nextStyle = statusIdx + 1 === STATUSES.length - 1 ? 'success' : 'primary';
      statusBtns.push(
        `<tg-button type="callback_data" style="${nextStyle}" data="st:next">➡️ ${escapeHtml(STATUSES[statusIdx + 1].label)}</tg-button>`
      );
    } else {
      statusBtns.push('<tg-button type="disabled" style="success">✅ Проект завершён</tg-button>');
    }
    blocks.push(`<tg-button-row align="left">${statusBtns.join('')}</tg-button-row>`);
  }

  // Кнопки быстрой связи
  const contactBtns = [];
  if (contact.type === 'telegram') {
    contactBtns.push(
      `<tg-button type="url" style="primary" url="${escapeAttr(contact.tgUrl)}">💬 Написать в Telegram</tg-button>`
    );
  } else if (contact.type === 'phone') {
    contactBtns.push(
      `<tg-button type="url" style="primary" url="https://t.me/+${escapeAttr(contact.digits)}">💬 Telegram</tg-button>`
    );
    contactBtns.push(
      `<tg-button type="url" style="success" url="https://wa.me/${escapeAttr(contact.digits)}">📱 WhatsApp</tg-button>`
    );
  }
  contactBtns.push(`<tg-button type="copy_text" text="${escapeAttr(f.email)}">📋 Email</tg-button>`);
  blocks.push(`<tg-button-row align="left">${contactBtns.join('')}</tg-button-row>`);

  // Хештеги для поиска в Telegram
  const tags = buildHashtags({ f, country, est, files, status: hasDb ? curStatus : null });
  if (tags.length) {
    blocks.push('<p>' + tags.join(' ') + '</p>');
  }

  // Футер со временем
  const lastChange = history && history.length > 1 ? history[history.length - 1] : null;
  let footer = `Отправлено <tg-time unix="${createdAt}" format="wDT">${formatUtcFallback(createdAt)}</tg-time>`;
  if (lastChange) {
    footer += ` · обновлено <tg-time unix="${lastChange.at}" format="wDT">${formatUtcFallback(lastChange.at)}</tg-time>`;
  }
  blocks.push(`<footer>${footer}</footer>`);

  const richMessage = { html: blocks.join('\n') };
  if (media.length) richMessage.media = media;
  return richMessage;
}

/* ---------- Парсеры и утилиты ---------- */

function buildHashtags({ f, country, est, files, status }) {
  const tags = [];
  const add = (tag) => {
    if (tag && !tags.includes(tag)) tags.push(tag);
  };

  if (status) add(status.tag);

  if (est.level) {
    const clean = est.level
      .replace(/\([^)]*\)/g, '')
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, '');
    if (clean) add('#' + clean);
  } else {
    add('#безрасчёта');
  }

  const langMap = { русский: '#ru', казахский: '#kk', английский: '#en' };
  const langTag = langMap[String(f.language || '').toLowerCase()];
  if (langTag) add(langTag);

  if (country && /^[A-Za-z]{2}$/.test(country)) add('#' + country.toLowerCase());
  if (est.cardCode) add('#визитка');
  if (est.hasDiscount) add('#скидка');
  if (files.some((x) => x.field === 'attachment')) add('#стз');
  if (files.some((x) => x.field === 'kp_attachment')) add('#кп');

  return tags;
}

function buildFileCaption(field, est) {
  if (field === 'kp_attachment') {
    return est.total ? 'Предварительное КП · ' + est.total : 'Предварительное КП';
  }
  return FILE_FIELDS[field] || 'Вложение';
}

function parseEstimate(raw) {
  const empty = { cardCode: '', skipped: false, total: '', level: '', term: '', hasDiscount: false, rows: [] };
  if (!raw) return empty;
  const parts = raw
    .split(/\s*\|\s*/)
    .map((s) => s.trim())
    .filter(Boolean);

  let cardCode = '';
  const kept = [];
  for (const part of parts) {
    const m = part.match(/^пришёл по визитке,\s*код\s+(.+)$/i);
    if (m) cardCode = m[1].trim();
    else kept.push(part);
  }

  if (!kept.length || kept[0].toLowerCase() === 'не приложен') {
    return { ...empty, cardCode, skipped: kept.length > 0 };
  }

  const [total, ...rest] = kept;
  let level = '';
  let term = '';
  let hasDiscount = false;
  const rows = [];

  for (const item of rest) {
    if (/^пользователей:\s*/i.test(item)) {
      rows.push(['Пользователи', item.replace(/^пользователей:\s*/i, '')]);
    } else if (/^данные:\s*/i.test(item)) {
      rows.push(['Данные', item.replace(/^данные:\s*/i, '')]);
    } else if (/^срок:\s*/i.test(item)) {
      term = item.replace(/^срок:\s*/i, '');
      rows.push(['Срок', term]);
    } else if (/^скидка\s*/i.test(item)) {
      hasDiscount = true;
      rows.push(['Скидка', item.replace(/^скидка\s*/i, '')]);
    } else if (!level) {
      level = item;
      rows.push(['Уровень', item]);
    } else {
      rows.push(['Параметр', item]);
    }
  }

  return { cardCode, skipped: false, total, level, term, hasDiscount, rows };
}

function parseContact(raw) {
  if (!raw) return { type: 'none' };
  const s = raw.trim();
  const tgMatch = s.match(/^(?:@|(?:https?:\/\/)?(?:t\.me|telegram\.me)\/)([A-Za-z0-9_]{5,32})\/?$/i);
  if (tgMatch) {
    const handle = tgMatch[1];
    return { type: 'telegram', handle, tgUrl: 'https://t.me/' + handle };
  }
  if (!/[A-Za-zА-Яа-яЁё]/.test(s)) {
    let digits = s.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('8') && !s.startsWith('+')) {
      digits = '7' + digits.slice(1);
    }
    if (digits.length >= 10 && digits.length <= 15) {
      return { type: 'phone', digits };
    }
  }
  return { type: 'text' };
}

function extractDocumentFileIds(blocks, out = []) {
  if (!Array.isArray(blocks)) return out;
  for (const b of blocks) {
    if (!b || typeof b !== 'object') continue;
    if (b.type === 'document' && b.document && b.document.file_id) {
      out.push(b.document.file_id);
    }
    if (Array.isArray(b.blocks)) extractDocumentFileIds(b.blocks, out);
    if (Array.isArray(b.items)) {
      for (const item of b.items) extractDocumentFileIds(item && item.blocks, out);
    }
  }
  return out;
}

function telegram(env) {
  const base = (env.TG_API || 'https://api.telegram.org') + '/bot' + env.BOT_TOKEN + '/';
  return async function call(method, payload) {
    const isForm = payload instanceof FormData;
    const res = await fetch(base + method, {
      method: 'POST',
      headers: isForm ? undefined : { 'Content-Type': 'application/json' },
      body: isForm ? payload : JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.ok) throw new Error(data.description || 'HTTP ' + res.status);
    return data.result;
  };
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function countryFlag(code) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '';
  return code
    .toUpperCase()
    .replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

function formatUtcFallback(unixSec) {
  const d = new Date(unixSec * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

function allowedOrigin(origin, env) {
  if (!origin) return false;
  return String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean)
    .includes(origin);
}

function str(v) {
  return typeof v === 'string' ? v.trim() : '';
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

/* ---------- Таблица рекордов мини-игры (/api/scores) ---------- */

let leaderboardReady = false;

async function ensureLeaderboardTable(db) {
  if (leaderboardReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS leaderboard (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nickname TEXT NOT NULL,
        score INTEGER NOT NULL,
        kills INTEGER NOT NULL DEFAULT 0,
        wave INTEGER NOT NULL DEFAULT 1,
        country TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`
    )
    .run();
  await db
    .prepare(
      `CREATE INDEX IF NOT EXISTS idx_leaderboard_score
       ON leaderboard (score DESC, kills DESC, created_at ASC)`
    )
    .run();
  leaderboardReady = true;
}

async function handleScores(request, env, url) {
  const origin = request.headers.get('Origin') || '';
  const sameOrigin = origin === url.origin || (!origin && request.headers.get('Sec-Fetch-Site') === 'same-origin');
  const allowed = sameOrigin || allowedOrigin(origin, env);
  const cors = allowed && origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {};

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: allowed ? 204 : 403,
      headers: {
        ...cors,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  if (!env.DB) return json({ ok: false, error: 'db_not_configured' }, 503, cors);

  try {
    await ensureLeaderboardTable(env.DB);
  } catch (e) {
    return json({ ok: false, error: 'db_init_error' }, 500, cors);
  }

  if (request.method === 'GET') {
    try {
      const { results } = await env.DB.prepare(
        `SELECT id, nickname, score, kills, wave, created_at
         FROM leaderboard
         ORDER BY score DESC, kills DESC, created_at ASC
         LIMIT 15`
      ).all();
      return json({ ok: true, scores: results || [] }, 200, cors);
    } catch (e) {
      return json({ ok: false, error: 'db_error' }, 500, cors);
    }
  }

  if (request.method === 'POST') {
    if (!allowed) return json({ ok: false, error: 'origin' }, 403, cors);

    if (env.LIMITER) {
      const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
      const { success } = await env.LIMITER.limit({ key: 'score:' + ip });
      if (!success) return json({ ok: false, error: 'rate' }, 429, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ ok: false, error: 'json' }, 400, cors);
    }

    const rawNick = str(body && body.nickname).replace(/[\r\n\t<>]/g, '').slice(0, 20);
    const nickname = rawNick || 'Пилот';
    const score = Math.max(0, Math.min(9999999, Math.floor(Number(body && body.score) || 0)));
    const kills = Math.max(0, Math.min(99999, Math.floor(Number(body && body.kills) || 0)));
    const wave = Math.max(1, Math.min(999, Math.floor(Number(body && body.wave) || 1)));
    const country = (request.cf && request.cf.country) || '';

    if (score <= 0) return json({ ok: false, error: 'invalid_score' }, 400, cors);

    try {
      const ins = await env.DB.prepare(
        `INSERT INTO leaderboard (nickname, score, kills, wave, country)
         VALUES (?1, ?2, ?3, ?4, ?5)`
      )
        .bind(nickname, score, kills, wave, country)
        .run();

      const insertedId = ins && ins.meta ? ins.meta.last_row_id : null;

      const rankRow = await env.DB.prepare(
        `SELECT COUNT(*) + 1 AS rank FROM leaderboard WHERE score > ?1`
      )
        .bind(score)
        .first();

      const { results } = await env.DB.prepare(
        `SELECT id, nickname, score, kills, wave, created_at
         FROM leaderboard
         ORDER BY score DESC, kills DESC, created_at ASC
         LIMIT 15`
      ).all();

      return json(
        {
          ok: true,
          id: insertedId,
          rank: rankRow ? rankRow.rank : 1,
          scores: results || [],
        },
        200,
        cors
      );
    } catch (e) {
      return json({ ok: false, error: 'db_error' }, 500, cors);
    }
  }

  return json({ ok: false, error: 'method' }, 405, cors);
}
