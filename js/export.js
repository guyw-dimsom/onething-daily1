/* Value in Action - 내보내기 모듈 (전역 스크립트, ES module 아님)
   생성 함수는 인자로 받은 데이터만 사용하는 순수 함수, download만 DOM 사용 */
(function () {
  'use strict';

  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var DEFAULT_QUESTIONS = [
    { id: 'q1', no: 1, type: 'text', label: '오늘 나의 핵심 가치 중 무엇을 실천했나요?' },
    { id: 'q2', no: 2, type: 'text', label: '그 행동은 내가 원해서 선택한 것인가요, 해야 하기 때문에 한 것인가요?' },
    { id: 'q3', no: 3, type: 'text', label: '그 행동을 하고 난 뒤 어떤 감정을 느꼈나요?' },
    { id: 'q4', no: 4, type: 'text', label: '오늘 충분히 충족되지 못한 핵심 가치는 무엇인가요?' },
    { id: 'q5', no: 5, type: 'text', label: '내일 나의 핵심 가치를 위해 어떤 작은 선택을 할 수 있나요?' }
  ];
  var DEFAULT_HEADER = {
    kicker: '04  VALUE IN ACTION  /  DAY 01',
    title: '발견한 가치를 일상에서 검증하기',
    coreValueLabel: '나의 핵심 가치'
  };
  var BOM = '\uFEFF';
  var ENTRY_KEYS = ['coreValue', 'q1', 'q2', 'q3', 'q4', 'q5'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function has(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function questions() {
    return Array.isArray(window.QUESTIONS) && window.QUESTIONS.length ? window.QUESTIONS : DEFAULT_QUESTIONS;
  }

  function headerText() {
    var h = window.HEADER_TEXT;
    var ok = isPlainObject(h);
    return {
      kicker: ok && typeof h.kicker === 'string' && h.kicker ? h.kicker : DEFAULT_HEADER.kicker,
      title: ok && typeof h.title === 'string' && h.title ? h.title : DEFAULT_HEADER.title,
      coreValueLabel: ok && typeof h.coreValueLabel === 'string' && h.coreValueLabel ? h.coreValueLabel : DEFAULT_HEADER.coreValueLabel
    };
  }

  // storage.js의 hasContent와 동일 기준 (순수성을 위해 로컬 구현)
  function hasContent(entry) {
    if (!isPlainObject(entry)) return false;
    for (var i = 0; i < ENTRY_KEYS.length; i++) {
      var v = entry[ENTRY_KEYS[i]];
      if (typeof v === 'string' && v.trim() !== '') return true;
    }
    return false;
  }

  function normDays(days) {
    if (!Array.isArray(days)) return [];
    return days.filter(function (d) { return typeof d === 'string'; });
  }

  function entryOf(all, date) {
    if (!isPlainObject(all) || !has(all, date)) return null;
    return hasContent(all[date]) ? all[date] : null;
  }

  function str(v) { return typeof v === 'string' ? v : ''; }

  function weekdayOf(date) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) return '';
    var dt = new Date(+m[1], +m[2] - 1, +m[3]);
    var w = WEEKDAYS[dt.getDay()];
    return w ? ' (' + w + ')' : '';
  }

  function toDate(now) {
    if (now instanceof Date && !isNaN(now.getTime())) return now;
    return new Date();
  }

  function nowLocal(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function nowIso(d) {
    var off = -d.getTimezoneOffset();
    var sign = off >= 0 ? '+' : '-';
    off = Math.abs(off);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) +
      sign + pad(Math.floor(off / 60)) + ':' + pad(off % 60);
  }

  // 오래된 날 -> 오늘 (오늘-6일 ~ 오늘)
  function rangeDays() {
    try {
      return window.ValueStore.last7Days().slice().reverse();
    } catch (e) {
      return [];
    }
  }

  function hasAny(all, days) {
    var list = normDays(days);
    for (var i = 0; i < list.length; i++) {
      if (entryOf(all, list[i])) return true;
    }
    return false;
  }

  function answerLines(v) {
    var s = str(v);
    if (s.trim() === '') return '→ (답변 없음)';
    var lines = s.replace(/\r\n?/g, '\n').split('\n');
    return '→ ' + lines.map(function (l, i) { return i === 0 ? l : '   ' + l; }).join('\n');
  }

  function buildText(all, days, now) {
    var list = normDays(days);
    var d = toDate(now);
    var qs = questions();
    var hd = headerText();
    var recorded = list.filter(function (x) { return entryOf(all, x); }).length;
    var first = list.length ? list[0] : '';
    var last = list.length ? list[list.length - 1] : '';
    var bar = '==============================';
    var out = [];

    out.push(hd.kicker);
    out.push(hd.title);
    out.push('기간: ' + first + ' ~ ' + last + ' (' + list.length + '일 중 ' + recorded + '일 기록)');
    out.push('내보낸 시각: ' + nowLocal(d));
    out.push('');

    list.forEach(function (date) {
      var e = entryOf(all, date);
      out.push(bar);
      if (!e) {
        out.push(date + weekdayOf(date) + '  (기록 없음)');
        out.push(bar);
        out.push('');
        return;
      }
      out.push(date + weekdayOf(date));
      var cv = str(e.coreValue);
      out.push(hd.coreValueLabel + ': ' + answerLines(cv).slice(2));
      out.push(bar);
      qs.forEach(function (q, i) {
        out.push('Q' + q.no + '. ' + q.label);
        out.push(answerLines(e[q.id]));
        if (i < qs.length - 1) out.push('');
      });
      out.push('');
    });

    return out.join('\n');
  }

  function buildJson(all, days, now) {
    var list = normDays(days);
    var d = toDate(now);
    var entries = {};
    list.forEach(function (date) {
      var e = entryOf(all, date);
      if (!e) return;
      var o = {};
      ENTRY_KEYS.forEach(function (k) { o[k] = str(e[k]); });
      o.updatedAt = str(e.updatedAt);
      entries[date] = o;
    });
    return JSON.stringify({
      app: 'value-in-action',
      storageKey: 'valueInAction.v1',
      exportedAt: nowIso(d),
      range: { from: list.length ? list[0] : '', to: list.length ? list[list.length - 1] : '' },
      entries: entries
    }, null, 2);
  }

  function fileName(days, ext) {
    var list = normDays(days);
    var e = String(ext == null ? '' : ext).replace(/^\./, '');
    var from = list.length ? list[0] : '';
    var to = list.length ? list[list.length - 1] : '';
    return 'value-in-action_' + from + '_' + to + (e ? '.' + e : '');
  }

  function download(name, mime, content) {
    var url = null;
    var a = null;
    try {
      if (typeof Blob === 'undefined' || !window.URL || typeof window.URL.createObjectURL !== 'function') return false;
      var probe = document.createElement('a');
      if (!('download' in probe)) return false;
      var text = String(content == null ? '' : content);
      // txt만 BOM 부착 (json은 BOM 없음)
      if (/^text\/plain/i.test(String(mime)) && text.charAt(0) !== BOM) text = BOM + text;
      var blob = new Blob([text], { type: String(mime || 'application/octet-stream') });
      url = window.URL.createObjectURL(blob);
      a = probe;
      a.href = url;
      a.download = String(name);
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e1) { /* 무시 */ }
        try { window.URL.revokeObjectURL(url); } catch (e2) { /* 무시 */ }
      }, 1000);
      return true;
    } catch (e) {
      try { if (a && a.parentNode) a.parentNode.removeChild(a); } catch (e3) { /* 무시 */ }
      try { if (url) window.URL.revokeObjectURL(url); } catch (e4) { /* 무시 */ }
      return false;
    }
  }

  window.ValueExport = {
    rangeDays: rangeDays,
    hasAny: hasAny,
    buildText: buildText,
    buildJson: buildJson,
    fileName: fileName,
    download: download
  };
})();
