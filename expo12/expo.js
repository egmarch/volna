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

  var status = document.getElementById('status');
  if (status) {
    var s = statusFor(today, count);
    status.querySelector('.pill').textContent = s.pill;
    status.querySelector('.status-text').textContent = s.text;
    status.hidden = false;
  }

  all('[data-release]').forEach(function (el) {
    var open = isOpen(today, el.dataset.release);
    el.dataset.open = open;
    if (open && el.dataset.href) el.setAttribute('href', el.dataset.href);
    var label = el.querySelector('.card-go');
    if (label) label.textContent = open ? 'Читать обзор →' : 'Откроется ' + human(el.dataset.release);
  });
})(this);
