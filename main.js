// Language toggle, open-now pill and today's hours row. No trackers.
(function () {
  var ruNodes = document.querySelectorAll('[data-ru]');
  ruNodes.forEach(function (el) { el.setAttribute('data-en', el.innerHTML); });
  var lang = 'en';
  var btn = document.querySelector('.lang');

  function setLang(next) {
    lang = next;
    document.documentElement.lang = next;
    ruNodes.forEach(function (el) { var v = el.getAttribute(next === 'ru' ? 'data-ru' : 'data-en'); if (v !== null && el.hasAttribute('data-ru')) el.innerHTML = v; });
    var spans = btn.querySelectorAll('span');
    spans[0].classList.toggle('on', next === 'en');
    spans[1].classList.toggle('on', next === 'ru');
    updateOpen();
    document.dispatchEvent(new CustomEvent('langchange', { detail: next }));
  }
  btn.addEventListener('click', function () { setLang(lang === 'en' ? 'ru' : 'en'); });
  window.terraLang = function () { return lang; };

  // Hours from Google: Mon-Fri 7-18, Sat 7-14, Sun closed.
  var CLOSED_DATES = { '12-25': true, '01-01': true };
  var HOURS = { 0: null, 1: [7, 18], 2: [7, 18], 3: [7, 18], 4: [7, 18], 5: [7, 18], 6: [7, 14] };
  function nyNow() {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    var map = {}; parts.forEach(function (p) { map[p.type] = p.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var md = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: '2-digit', day: '2-digit' }).format(new Date()).replace('/', '-');
    return { day: days[map.weekday], h: (+map.hour % 24) + (+map.minute) / 60, holiday: !!CLOSED_DATES[md] };
  }
  function fmt(h) { if (lang === 'ru') return h + ':00'; return (h > 12 ? h - 12 : h) + (h >= 12 ? ' PM' : ' AM'); }
  function updateOpen() {
    var pill = document.getElementById('openNow');
    var n = nyNow(); var t = n.holiday ? null : HOURS[n.day];
    var open = t && n.h >= t[0] && n.h < t[1];
    pill.classList.toggle('is-open', !!open);
    pill.classList.toggle('is-closed', !open);
    if (open) {
      pill.textContent = lang === 'ru' ? 'Сейчас открыто, до ' + fmt(t[1]) : 'Open now, until ' + fmt(t[1]);
    } else {
      var d = n.day, label;
      if (t && n.h < t[0]) { label = lang === 'ru' ? 'сегодня в ' + fmt(t[0]) : 'today at ' + fmt(t[0]); }
      else {
        do { d = (d + 1) % 7; } while (!HOURS[d]);
        var namesEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        var namesRu = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
        label = lang === 'ru' ? namesRu[d] + ' в ' + fmt(HOURS[d][0]) : namesEn[d] + ' at ' + fmt(HOURS[d][0]);
      }
      pill.textContent = lang === 'ru' ? 'Сейчас закрыто, откроется ' + label : 'Closed now, opens ' + label;
    }
    document.querySelectorAll('.hours tr').forEach(function (tr) { tr.classList.toggle('today', +tr.dataset.day === n.day); });
  }
  updateOpen();
  setInterval(updateOpen, 60000);

  // Phone action bar: appears once the hero buttons scroll away.
  var bar = document.getElementById('actionbar');
  var heroCta = document.querySelector('.hero .hero-cta');
  if (bar && heroCta && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var on = !es[0].isIntersecting && es[0].boundingClientRect.top < 0;
      bar.classList.toggle('show', on);
      document.body.classList.toggle('bar-on', on);
      bar.setAttribute('aria-hidden', on ? 'false' : 'true');
      bar.querySelectorAll('a').forEach(function (a) { a.tabIndex = on ? 0 : -1; });
    }).observe(heroCta);
  }
})();
