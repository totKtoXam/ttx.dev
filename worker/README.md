# Приём заявок в Telegram (Rich Message + статусы в D1)

Форма на сайте отправляет заявку в этот Cloudflare Worker, а он отправляет её в Telegram одним Rich Message (`sendRichMessage` / Rich HTML): таблица клиента, расчёт калькулятора, задача, встроенные файлы ТЗ/КП, хештеги для поиска и кнопки переключения статусов проекта (`Новый → Оценка → Переговоры → Заключение → MVP → Разработка → На гарантии → Завершено`).

Всё бесплатно: на бесплатном тарифе Cloudflare 100 тысяч запросов в сутки и D1 SQLite без банковской карты.

Воркер принимает заявки только с адресов из `ALLOWED_ORIGINS` и не больше 5 в минуту с одного IP.

## Настройка, один раз

### 1. Бот

1. В Telegram откройте [@BotFather](https://t.me/BotFather), отправьте `/newbot`, задайте имя. BotFather пришлёт токен вида `123456:ABC...`.
2. Откройте своего нового бота и нажмите «Старт», иначе он не сможет вам писать.
3. Узнайте свой chat id: напишите боту [@userinfobot](https://t.me/userinfobot), он ответит числом `Id`.
   Если заявки должны приходить в группу, добавьте бота в группу, напишите там что-нибудь и откройте в браузере `https://api.telegram.org/bot<ТОКЕН>/getUpdates`: id группы отрицательный, вида `-100...`.

### 2. Воркер, D1 и Webhook

Нужен Node.js. В папке `worker`:

```bash
npx wrangler login                       # откроется браузер, войдите в Cloudflare
npx wrangler d1 execute ttxdev-db --remote --file=schema.sql  # создать таблицы orders и auth_tokens в D1
npx wrangler secret put BOT_TOKEN        # вставьте токен бота
npx wrangler secret put CHAT_ID          # вставьте chat id
npx wrangler secret put WEBHOOK_SECRET   # любая случайная строка (защита webhook от Telegram)
# Опционально, если заявки идут в группу или админов несколько:
# npx wrangler secret put ADMIN_TG_IDS   # Telegram user_id админов через запятую
npx wrangler deploy
```

`wrangler deploy` напечатает адрес вида `https://ttx-brief.<имя>.workers.dev`.
Админка заказов будет доступна по адресу `https://ttx-brief.<имя>.workers.dev/admin`. Вход — через Telegram (кнопка «Войти через Telegram» на странице или команда `/admin` напрямую боту). Файлы в админке и БД не хранятся — клик по файлу ведёт прямо на сообщение в Telegram.

Чтобы работали кнопки переключения статусов и переходы к файлам в личном чате с ботом, один раз привяжите webhook бота к воркеру:

```bash
curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://ttx-brief.<имя>.workers.dev/tg-webhook","secret_token":"<WEBHOOK_SECRET>","allowed_updates":["callback_query","message"]}'
```

### 3. Сайт

Впишите этот адрес в `assets/js/config.js` → `formEndpoint` и опубликуйте сайт. Отправьте тестовую заявку: она должна прийти боту.

## Если что-то поменялось

- **Сайт переехал на свой домен.** Добавьте адрес в `ALLOWED_ORIGINS` в `wrangler.toml` через запятую, например `"https://totktoxam.github.io, https://ttx.dev"`, и снова `npx wrangler deploy`.
- **Токен утёк или надо сменить.** В @BotFather `/revoke`, затем `npx wrangler secret put BOT_TOKEN` с новым токеном. Сайт трогать не нужно.
- **Заявки не приходят.** `npx wrangler tail` показывает запросы и ошибки воркера в реальном времени.
