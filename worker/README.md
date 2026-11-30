# Приём заявок в Telegram

Сайт и обработчик заявок работают в **одном** Cloudflare Worker (`ttxdev`, конфиг в корневом [`wrangler.jsonc`](../wrangler.jsonc)):
- Статика сайта из `./dist` отдаётся напрямую с CDN Cloudflare.
- Запросы формы на `/api/brief` попадают в `worker/index.js`, который отправляет заявку одним Telegram Rich Message (`sendRichMessage` с встроенными ТЗ/КП, хештегами и кнопками статусов) и сохраняет её в Cloudflare D1 (`ttxdev-db`).
- `/tg-webhook` обрабатывает кнопки смены статусов, команду `/admin` и переходы к сообщениям с файлами.
- `/admin` — админка заявок (работает в браузере и как Telegram Mini App, вход через Telegram). Файлы в БД не хранятся — ссылки ведут на сообщение в Telegram.

Воркер принимает заявки со своего же домена автоматически (и дополнительно с адресов из `ALLOWED_ORIGINS`), не больше 5 заявок в минуту с одного IP.

## Настройка секретов (один раз)

### 1. Бот

1. В Telegram откройте [@BotFather](https://t.me/BotFather), отправьте `/newbot`, задайте имя. BotFather пришлёт токен вида `123456:ABC...`.
2. Откройте своего нового бота и нажмите «Старт», иначе он не сможет вам писать.
3. Узнайте свой chat id: напишите боту [@userinfobot](https://t.me/userinfobot), он ответит числом `Id`.
   Если заявки должны приходить в группу, добавьте бота в группу, напишите там что-нибудь и откройте в браузере `https://api.telegram.org/bot<ТОКЕН>/getUpdates`: id группы отрицательный, вида `-100...`.

### 2. База D1, секреты и Webhook

Примените схему D1 и задайте секреты `BOT_TOKEN`, `CHAT_ID`, `WEBHOOK_SECRET` (произвольная случайная строка, например 64 HEX-символа) из корня проекта:

```bash
npx wrangler login
npx wrangler d1 execute ttxdev-db --remote --file=worker/schema.sql
npx wrangler secret put BOT_TOKEN
npx wrangler secret put CHAT_ID
npx wrangler secret put WEBHOOK_SECRET
# Опционально, если заявки идут в группу или админов несколько:
# npx wrangler secret put ADMIN_TG_IDS
```

После деплоя один раз привяжите webhook бота к воркеру:

```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://ttxdev.ttx-dev.workers.dev/tg-webhook","secret_token":"<WEBHOOK_SECRET>","allowed_updates":["callback_query","message"]}'
```

### 3. Сборка и деплой

В Cloudflare Workers Builds:
- **Build command:** `mkdir -p dist && cp -r *.html assets vizitka dist`
- **Deploy command:** `npx wrangler deploy`
- **Preview command:** `npx wrangler preview`

## Если что-то поменялось

- **Подключили свой домен (например, `ttx.dev`).** Ничего менять в конфиге не нужно: запросы с того же домена на `/api/brief` разрешены автоматически.
- **Токен утёк или надо сменить.** В @BotFather `/revoke`, затем обновите секрет `BOT_TOKEN`.
- **Заявки не приходят.** `npx wrangler tail` в корне проекта показывает запросы и ошибки воркера в реальном времени.
