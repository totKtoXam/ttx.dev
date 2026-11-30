# Приём заявок в Telegram

Сайт и обработчик заявок работают в **одном** Cloudflare Worker (`ttxdev`, конфиг в корневом [`wrangler.jsonc`](../wrangler.jsonc)):
- Статика сайта из `./dist` отдаётся напрямую с CDN Cloudflare.
- Запросы формы на `/api/brief` попадают в `worker/index.js`, который пересылает текст заявки, файл ТЗ и PDF-расчёт в Telegram. Токен бота хранится в секретах воркера и на сайт не попадает.

Воркер принимает заявки со своего же домена автоматически (и дополнительно с адресов из `ALLOWED_ORIGINS`), не больше 5 заявок в минуту с одного IP.

## Настройка секретов (один раз)

### 1. Бот

1. В Telegram откройте [@BotFather](https://t.me/BotFather), отправьте `/newbot`, задайте имя. BotFather пришлёт токен вида `123456:ABC...`.
2. Откройте своего нового бота и нажмите «Старт», иначе он не сможет вам писать.
3. Узнайте свой chat id: напишите боту [@userinfobot](https://t.me/userinfobot), он ответит числом `Id`.
   Если заявки должны приходить в группу, добавьте бота в группу, напишите там что-нибудь и откройте в браузере `https://api.telegram.org/bot<ТОКЕН>/getUpdates`: id группы отрицательный, вида `-100...`.

### 2. Секреты в Cloudflare

Задайте секреты `BOT_TOKEN` и `CHAT_ID` в панели Cloudflare (**Workers & Pages → ttxdev → Settings → Variables and Secrets**) либо из корня проекта через терминал:

```bash
npx wrangler login
npx wrangler secret put BOT_TOKEN
npx wrangler secret put CHAT_ID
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
