/*
 * Приём заявок с сайта ttx.dev (/api/brief) и пересылка в Telegram.
 *
 * Работает в одном Cloudflare Worker вместе со статикой сайта (см. корневой wrangler.jsonc).
 * Статика отдаётся напрямую с CDN, а запросы к /api/* попадают сюда.
 *
 * Настройки (wrangler.jsonc и секреты):
 *   BOT_TOKEN        секрет, токен бота от @BotFather
 *   CHAT_ID          секрет, куда слать заявки (ваш id или id группы)
 *   ALLOWED_ORIGINS  дополнительные адреса через запятую (свой же домен разрешён автоматически)
 *   MAX_FILE_MB      лимит одного файла, по умолчанию 10
 *   LIMITER          привязка Rate Limiting: не больше 5 заявок в минуту с одного IP
 */

const LIMITS = { name: 120, company: 160, email: 160, phone: 80, message: 5000, estimate: 1000, language: 40 };
const FILE_FIELDS = { attachment: 'ТЗ от клиента', kp_attachment: 'Расчёт из калькулятора' };
const TG_TEXT_MAX = 4096;
const EXPANDABLE_MSG_LEN = 350;
const EXPANDABLE_MSG_LINES = 6;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/brief') {
      return env.ASSETS ? env.ASSETS.fetch(request) : json({ ok: false, error: 'not_found' }, 404);
    }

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
    // Отвечаем «ок», чтобы бот не понял, что его отсеяли.
    if (str(form.get('_honey'))) return json({ ok: true }, 200, cors);

    const f = {};
    for (const key of Object.keys(LIMITS)) f[key] = str(form.get(key)).slice(0, LIMITS[key]);
    if (!f.name || !f.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) {
      return json({ ok: false, error: 'fields' }, 400, cors);
    }

    const maxBytes = (Number(env.MAX_FILE_MB) || 10) * 1024 * 1024;
    const files = [];
    for (const field of Object.keys(FILE_FIELDS)) {
      const file = form.get(field);
      if (!file || typeof file === 'string' || !file.size) continue;
      if (file.size > maxBytes) return json({ ok: false, error: 'file' }, 413, cors);
      files.push({ field, file, label: FILE_FIELDS[field] });
    }

    const tg = telegram(env);
    const est = parseEstimate(f.estimate);
    const contact = parseContact(f.phone);
    const { html, truncated } = buildRichMessage(f, request, est, contact, files);
    const replyMarkup = buildReplyMarkup(contact);

    let first;
    try {
      const payload = {
        chat_id: env.CHAT_ID,
        text: html,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
      };
      if (replyMarkup) payload.reply_markup = replyMarkup;
      first = await tg('sendMessage', payload);
      if (truncated) {
        const plain = buildPlainText(f, request);
        files.unshift({
          field: 'full_text',
          file: new File([plain], 'zayavka.txt', { type: 'text/plain; charset=utf-8' }),
          label: 'Полный текст заявки',
        });
      }
    } catch (e) {
      console.error({ event: 'sendMessage_failed', error: e.message });
      return json({ ok: false, error: 'telegram' }, 502, cors);
    }

    // Заявка уже дошла. Если файл не перешлётся, пишем об этом отдельным сообщением, но клиенту отвечаем «ок».
    for (const item of files) {
      const { file, label } = item;
      const body = new FormData();
      body.append('chat_id', env.CHAT_ID);
      body.append('document', file, file.name || 'file');
      body.append('caption', buildFileCaption(item, f, est));
      body.append('parse_mode', 'HTML');
      body.append('reply_parameters', JSON.stringify({ message_id: first.message_id, allow_sending_without_reply: true }));
      try {
        await tg('sendDocument', body);
      } catch (e) {
        console.error({ event: 'sendDocument_failed', file: file.name || caption, error: e.message });
        await tg('sendMessage', {
          chat_id: env.CHAT_ID,
          text:
            '⚠️ <b>Не удалось переслать файл</b> <code>' +
            escapeHtml(file.name || label) +
            '</code>: ' +
            escapeHtml(e.message) +
            '.\nПопросите клиента прислать его ещё раз.',
          parse_mode: 'HTML',
          reply_parameters: { message_id: first.message_id, allow_sending_without_reply: true },
        }).catch(() => {});
      }
    }

    return json({ ok: true }, 200, cors);
  },
};

function buildRichMessage(f, request, est, contact, files) {
  const header = ['<b>📩 Новая заявка · <a href="https://ttx.dev">ttx.dev</a></b>', ''];

  header.push('👤 <b>Клиент:</b> ' + escapeHtml(f.name));
  if (f.company) header.push('🏢 <b>Компания:</b> ' + escapeHtml(f.company));
  header.push('✉️ <b>Email:</b> ' + escapeHtml(f.email));

  if (f.phone) {
    const contactHtml =
      contact.type === 'telegram'
        ? '<a href="' + escapeAttr(contact.tgUrl) + '">@' + escapeHtml(contact.handle) + '</a>'
        : escapeHtml(f.phone);
    header.push('📞 <b>Контакт:</b> ' + contactHtml);
  }

  const meta = [];
  if (f.language) meta.push('🌐 <b>Язык:</b> ' + escapeHtml(f.language));
  const country = request.cf && request.cf.country;
  if (country) {
    const flag = countryFlag(country);
    meta.push((flag ? flag + ' ' : '🌍 ') + '<b>IP:</b> ' + escapeHtml(country));
  }
  if (meta.length) header.push(meta.join('  ·  '));

  if (est.cardCode) {
    header.push('🪪 <b>Визитка:</b> <code>' + escapeHtml(est.cardCode) + '</code>');
  }

  const sections = [header.join('\n')];

  if (est.total) {
    const estLines = ['💰 <b>' + escapeHtml(est.total) + '</b>'];
    for (const d of est.details) {
      estLines.push('• ' + escapeHtml(capitalize(d)));
    }
    sections.push('🧮 <b>Предварительный расчёт</b>\n<blockquote>' + estLines.join('\n') + '</blockquote>');
  } else if (est.skipped) {
    sections.push('🧮 <b>Расчёт:</b> <i>не приложен</i>');
  }

  const footerSections = [];
  if (files.length) {
    const list = files.map(
      ({ file, label }) =>
        '• ' + escapeHtml(label) + ' — <code>' + escapeHtml(file.name || 'file') + '</code> (' + formatBytes(file.size) + ')'
    );
    footerSections.push('📎 <b>Вложения (' + files.length + '):</b>\n' + list.join('\n'));
  }

  // Telegram ограничивает видимую длину текста (без HTML-тегов) до 4096 символов.
  // Режем именно исходный текст задачи ДО оборачивания в HTML, чтобы не сломать теги и сущности.
  const prefix = sections.join('\n\n') + '\n\n📝 <b>Задача</b>\n';
  const suffix = footerSections.length ? '\n\n' + footerSections.join('\n\n') : '';
  const truncNote = '\n<i>Полный текст заявки прикреплён файлом ниже.</i>';

  const fixedVisibleLen = visibleLength(prefix) + visibleLength(suffix);
  const rawMsg = f.message;
  let displayMsg = rawMsg;
  let truncated = false;

  if (fixedVisibleLen + rawMsg.length > TG_TEXT_MAX) {
    const budget = Math.max(100, TG_TEXT_MAX - fixedVisibleLen - visibleLength(truncNote) - 4);
    displayMsg = trimCleanly(rawMsg, budget) + '…';
    truncated = true;
  }

  const isExpandable =
    displayMsg.length > EXPANDABLE_MSG_LEN || displayMsg.split('\n').length > EXPANDABLE_MSG_LINES;
  const quoteOpen = isExpandable ? '<blockquote expandable>' : '<blockquote>';
  const taskBlock = quoteOpen + escapeHtml(displayMsg) + '</blockquote>' + (truncated ? truncNote : '');

  return { html: prefix + taskBlock + suffix, truncated };
}

function buildFileCaption({ field, label }, f, est) {
  const who = escapeHtml(f.name);
  if (field === 'kp_attachment') {
    const sum = est.total ? ' · <b>' + escapeHtml(est.total) + '</b>' : '';
    return '📊 <b>Предварительное КП</b>' + sum + ' · ' + who;
  }
  if (field === 'attachment') {
    return '📄 <b>ТЗ от клиента</b> · ' + who;
  }
  return '📝 <b>' + escapeHtml(label) + '</b> · ' + who;
}

function buildReplyMarkup(contact) {
  const row = [];
  if (contact.type === 'telegram') {
    row.push({ text: '💬 Написать в Telegram', url: contact.tgUrl });
  } else if (contact.type === 'phone') {
    row.push({ text: '💬 Telegram', url: 'https://t.me/+' + contact.digits });
    row.push({ text: '📱 WhatsApp', url: 'https://wa.me/' + contact.digits });
  }
  return row.length ? { inline_keyboard: [row] } : null;
}

function parseEstimate(raw) {
  if (!raw) return { cardCode: '', skipped: false, total: '', details: [] };
  const parts = raw
    .split(/\s*\|\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
  let cardCode = '';
  const kept = [];
  for (const part of parts) {
    const m = part.match(/^пришёл по визитке,\s*код\s+(.+)$/i);
    if (m) {
      cardCode = m[1].trim();
    } else {
      kept.push(part);
    }
  }
  if (!kept.length || kept[0].toLowerCase() === 'не приложен') {
    return { cardCode, skipped: kept.length > 0, total: '', details: [] };
  }
  const [total, ...details] = kept;
  return { cardCode, skipped: false, total, details };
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

function buildPlainText(f, request) {
  const lines = ['Заявка с сайта ttx.dev', ''];
  lines.push('Имя: ' + f.name);
  if (f.company) lines.push('Компания: ' + f.company);
  lines.push('Email: ' + f.email);
  if (f.phone) lines.push('Телефон / Telegram: ' + f.phone);
  if (f.language) lines.push('Язык сайта: ' + f.language);
  if (f.estimate) lines.push('Расчёт: ' + f.estimate);
  const country = request.cf && request.cf.country;
  if (country) lines.push('Страна по IP: ' + country);
  lines.push('', 'Задача:', f.message);
  return lines.join('\n');
}

function escapeHtml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function visibleLength(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:amp|lt|gt|quot);/g, 'x').length;
}

function trimCleanly(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastBreak = Math.max(cut.lastIndexOf('\n'), cut.lastIndexOf(' '));
  return (lastBreak > max * 0.7 ? cut.slice(0, lastBreak) : cut).trimEnd();
}

function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

function countryFlag(code) {
  if (!code || !/^[A-Za-z]{2}$/.test(code)) return '';
  return code
    .toUpperCase()
    .replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1).replace('.', ',') + ' МБ';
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
