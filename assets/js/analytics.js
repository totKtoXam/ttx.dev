/*
 * Аналитика сайта: метки источника заявки, Яндекс Метрика и Cloudflare Web Analytics.
 *
 * 1. Источник визита. При первом заходе запоминаем utm_*, yclid/gclid/fbclid, внешний referrer
 *    и страницу входа (first touch), при каждом заходе с новыми метками обновляем last touch.
 *    Хранится в localStorage на 90 дней, уходит вместе с заявкой полем attribution.
 * 2. Яндекс Метрика грузится только если в config.js заполнен analytics.yandexMetrikaId.
 * 3. Cloudflare Web Analytics грузится только если заполнен analytics.cfBeaconToken
 *    (при автоматической установке в панели Cloudflare токен не нужен).
 *
 * Цели Метрики: lead_form (заявка отправлена), click_telegram, click_whatsapp, click_phone, click_email.
 */
(function () {
  'use strict';

  var KEY = 'ttx_attr';
  var TTL = 90 * 24 * 3600 * 1000;
  var CFG = (window.TTX_CONFIG && window.TTX_CONFIG.analytics) || {};
  var PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'yclid', 'gclid', 'fbclid'];

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.first && Date.now() - v.first.at < TTL) return v;
    } catch (e) {}
    return null;
  }

  function write(v) {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
  }

  function cut(s, n) { return String(s || '').slice(0, n || 200); }

  function capture() {
    var q;
    try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var touch = { at: Date.now(), landing: cut(location.pathname + location.search, 300) };
    var hasParams = false;
    for (var i = 0; i < PARAMS.length; i++) {
      var val = q.get(PARAMS[i]);
      if (val) { touch[PARAMS[i]] = cut(val); hasParams = true; }
    }
    var ref = '';
    try {
      if (document.referrer) {
        var r = new URL(document.referrer);
        if (r.hostname !== location.hostname && !/(^|\.)ttxdev\.kz$|\.workers\.dev$|totktoxam\.github\.io$/.test(r.hostname)) {
          ref = cut(r.origin + r.pathname, 300);
        }
      }
    } catch (e) {}
    if (ref) touch.referrer = ref;

    var saved = read();
    if (!saved) {
      write({ first: touch, last: touch });
    } else if (hasParams || ref) {
      saved.last = touch;
      write(saved);
    }
  }

  // Что отправляется с заявкой: первый и последний источник.
  function get() {
    var v = read();
    if (!v) return null;
    return { first: v.first, last: v.last };
  }

  /* ---------- Яндекс Метрика ---------- */
  var ymId = Number(CFG.yandexMetrikaId) || 0;
  function loadMetrika() {
    if (!ymId) return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) { if (document.scripts[j].src === r) return; }
      k = e.createElement(t); a = e.getElementsByTagName(t)[0];
      k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(ymId, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
    });
  }

  function goal(name, params) {
    try { if (ymId && window.ym) window.ym(ymId, 'reachGoal', name, params || {}); } catch (e) {}
  }

  // Клики по контактам считаем целями, где бы ни была ссылка (шапка, контакты, подвал).
  function wireContactGoals() {
    document.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest && ev.target.closest('a[href]');
      if (!a) return;
      var h = a.getAttribute('href') || '';
      if (/^https?:\/\/(t\.me|telegram\.me)\//i.test(h) || /^tg:/i.test(h)) goal('click_telegram');
      else if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(h)) goal('click_whatsapp');
      else if (/^tel:/i.test(h)) goal('click_phone');
      else if (/^mailto:/i.test(h)) goal('click_email');
    }, true);
  }

  /* ---------- Cloudflare Web Analytics (ручная установка) ---------- */
  function loadCfBeacon() {
    if (!CFG.cfBeaconToken) return;
    var s = document.createElement('script');
    s.defer = true;
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({ token: String(CFG.cfBeaconToken) }));
    document.head.appendChild(s);
  }

  capture();
  try { loadMetrika(); } catch (e) {}
  try { loadCfBeacon(); } catch (e) {}
  wireContactGoals();

  window.TTXAnalytics = { attribution: get, goal: goal };
})();
