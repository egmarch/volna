/* expo12: что показывать в зависимости от даты. Время — новосибирское (UTC+7). */
(function (root) {
  'use strict';
  var FIRST = '2026-12-01', LAST = '2026-12-03';
  var MONTH = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];

  function nskDate(ms) { return new Date(ms + 7 * 3600e3).toISOString().slice(0, 10); }
  function human(date) { return Number(date.slice(8)) + ' ' + MONTH[Number(date.slice(5, 7)) - 1]; }
  function isOpen(today, release) { return today >= release; }

  function dayState(today, date, hasReport) {
    if (hasReport) return 'published';
    if (today === date) return 'tonight';
    return today < date ? 'future' : 'late';
  }

  function stepState(today, date) { return today > date ? 'done' : today === date ? 'now' : 'next'; }

  function statusFor(today, count) {
    if (today < FIRST) return { pill: 'С 1 декабря', text: 'Разборы откроются на этой странице.' };
    if (today <= LAST) {
      var n = Number(today.slice(8));
      var text = ['Завтра здесь откроется второй разбор. Загляните.', 'Оба разбора открыты — на этой странице.', 'Сегодня последний день. Оба разбора — на этой странице.'][n - 1];
      return { pill: 'День ' + n + ' из 3', text: text };
    }
    return { pill: 'Итоги', text: count >= 3 ? 'Отчёты за все три дня — на этой странице.' : 'Разборы — на этой странице.' };
  }

  var api = { nskDate: nskDate, human: human, isOpen: isOpen, dayState: dayState, stepState: stepState, statusFor: statusFor };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  /* ---------- страница ---------- */
  var local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var test = local && new URLSearchParams(location.search).get('now'); // предпросмотр дат только локально
  var today = /^\d{4}-\d{2}-\d{2}$/.test(test || '') ? test : nskDate(Date.now());
  function all(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  var count = 0, newest = null;
  all('[data-day]').forEach(function (el) {
    var report = el.querySelector('.report');
    var state = dayState(today, el.dataset.date, !!report.textContent.trim());
    el.dataset.state = state;
    var note = el.querySelector('.day-note');
    if (state === 'published') { count++; newest = el; note.textContent = human(el.dataset.date); }
    else if (state === 'tonight') note.textContent = 'выйдет сегодня вечером';
    else if (state === 'future') note.textContent = 'выйдет ' + human(el.dataset.date) + ' вечером';
    else note.textContent = 'готовим, скоро появится';
    // невышедший день не раскрывается
    el.querySelector('summary').addEventListener('click', function (e) { if (state !== 'published') e.preventDefault(); });
  });
  if (newest) newest.open = true;

  all('[data-step]').forEach(function (el) {
    el.dataset.state = stepState(today, el.dataset.step);
    if (el.dataset.state === 'now') el.setAttribute('aria-current', 'step');
  });

  var gallery = document.getElementById('gallery');
  if (gallery && gallery.querySelector('img')) all('#gallery .soon').forEach(function (el) { el.hidden = true; });

  var timer = document.getElementById('timer');
  if (timer) {
    var until = Date.parse(timer.dataset.until);
    var start = Date.now(), t0 = local && test ? Date.parse(test + 'T12:00:00+07:00') : null; // ?now= двигает и таймер
    var u = {}; ['d', 'h', 'm', 's'].forEach(function (k) { u[k] = timer.querySelector('[data-u=' + k + ']'); });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var now = t0 === null ? Date.now() : t0 + (Date.now() - start);
      var left = Math.max(0, Math.floor((until - now) / 1000));
      if (!left) {
        timer.dataset.done = 'true';
        timer.hidden = true;
        clearInterval(iv);
        return;
      }
      u.d.textContent = Math.floor(left / 86400);
      u.h.textContent = pad(Math.floor(left % 86400 / 3600));
      u.m.textContent = pad(Math.floor(left % 3600 / 60));
      u.s.textContent = pad(left % 60);
    };
    var iv = setInterval(tick, 1000); tick();
    if (timer.dataset.done !== 'true') timer.hidden = false;
  }

  all('[data-release]').forEach(function (el) {
    var open = isOpen(today, el.dataset.release);
    el.dataset.open = open;
    if (open && el.dataset.href) el.setAttribute('href', el.dataset.href);
    var label = el.querySelector('.card-go');
    if (label) label.textContent = open ? 'Читать обзор →' : 'Откроется ' + human(el.dataset.release);
  });
  /* галерея видео: стрелки и автопрокрутка раз в 10 секунд */
  (function () {
    var strip = document.querySelector('.vids');
    if (!strip) return;
    var wrap = strip.parentNode, prev = wrap.querySelector('.prev'), next = wrap.querySelector('.next');
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paused = false;
    function step(dir) {
      var card = strip.querySelector('.vid');
      var w = card.getBoundingClientRect().width + 14;
      var max = strip.scrollWidth - strip.clientWidth;
      var to = strip.scrollLeft + dir * w;
      if (dir > 0 && strip.scrollLeft >= max - 4) to = 0;
      else if (dir < 0 && strip.scrollLeft <= 4) to = max;
      strip.scrollTo({ left: to, behavior: reduce ? 'auto' : 'smooth' });
    }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    ['mouseenter', 'focusin', 'touchstart'].forEach(function (e) { wrap.addEventListener(e, function () { paused = true; }, { passive: true }); });
    ['mouseleave', 'focusout', 'touchend'].forEach(function (e) { wrap.addEventListener(e, function () { paused = false; }, { passive: true }); });
    setInterval(function () { if (!paused && !document.hidden) step(1); }, 10000);
  })();
  /* плеер VK прямо на странице (без перехода в приложение) */
  (function () {
    var cards = all('a.vid[href*="clip-"]');
    if (!cards.length) return;
    var box = document.createElement('div');
    box.className = 'player'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Видео');
    box.innerHTML = '<div class="player-frame"><iframe title="Видео" allow="autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><button type="button" class="player-x" aria-label="Закрыть"></button>';
    document.body.appendChild(box);
    var frame = box.querySelector('iframe'), last = null;
    function open(a) {
      var m = /clip(-?\d+)_(\d+)/.exec(a.getAttribute('href'));
      if (!m) return false;
      last = a;
      frame.src = 'https://vkvideo.ru/video_ext.php?oid=' + m[1] + '&id=' + m[2] + '&hd=2&autoplay=1';
      box.hidden = false; document.documentElement.classList.add('player-on');
      box.querySelector('.player-x').focus();
      return true;
    }
    function close() {
      box.hidden = true; frame.src = 'about:blank';
      document.documentElement.classList.remove('player-on');
      if (last) last.focus();
    }
    cards.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        if (open(a)) e.preventDefault();
      });
    });
    box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('player-x')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) close(); });
  })();
})(this);
