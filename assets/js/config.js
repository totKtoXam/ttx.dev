/*
 * Настройки сайта. Всё, что может поменяться без правки вёрстки, лежит здесь.
 * Пустой контакт ('') на сайте и в PDF не показывается.
 */
window.TTX_CONFIG = {
  brand: 'ttx.dev',
  owner: 'Бейбарыс',        // имя на русском и казахском
  ownerLatin: 'Beibarys',   // имя на английской версии
  siteUrl: 'https://totktoxam.github.io/ttx.dev/',

  contacts: {
    github: 'https://github.com/totKtoXam',
    telegram: 'ttx_dev',   // без @
    phone: '+7 778 252 84 76',
    email: 'a2hhbS5iLjEzLjA5QGdtYWlsLmNvbQ==', // base64: на странице адрес обычный, но в исходниках его не найдут простые сборщики почты
    whatsapp: '77782528476',   // номер только цифрами
    linkedin: '',   // полная ссылка
  },

  /*
   * Куда уходят заявки с ТЗ. Сайт и обработчик заявок живут в одном Cloudflare Worker,
   * поэтому достаточно относительного пути /api/brief (токен бота лежит в секретах воркера).
   * Пока адрес пустой, форма предлагает написать в Telegram напрямую.
   */
  formEndpoint: '/api/brief',

  maxUploadMb: 10,

  /*
   * Аналитика (assets/js/analytics.js). Пустое значение = счётчик не подключается.
   * yandexMetrikaId: номер счётчика из metrika.yandex.ru (только цифры).
   * cfBeaconToken: токен Cloudflare Web Analytics, нужен только при ручной установке сниппета.
   */
  analytics: {
    yandexMetrikaId: '114999504',
    cfBeaconToken: '',
  },
};
