/* Value in Action - 저장소/날짜 유틸 (전역 스크립트, ES module 아님) */
(function () {
  'use strict';

  var STORAGE_KEY = 'valueInAction.v1';
  var REFLECTION_KEY = 'valueInAction.reflection.v1';

  window.QUESTIONS = [
    { id: 'q1', no: 1, type: 'text', label: '오늘 나의 핵심 가치 중 무엇을 실천했나요?' },
    { id: 'q2', no: 2, type: 'text', label: '그 행동은 내가 원해서 선택한 것인가요, 해야 하기 때문에 한 것인가요?' },
    { id: 'q3', no: 3, type: 'text', label: '그 행동을 하고 난 뒤 어떤 감정을 느꼈나요?' },
    { id: 'q4', no: 4, type: 'text', label: '오늘 충분히 충족되지 못한 핵심 가치는 무엇인가요?' },
    { id: 'q5', no: 5, type: 'text', label: '내일 나의 핵심 가치를 위해 어떤 작은 선택을 할 수 있나요?' }
  ];

  window.HEADER_TEXT = {
    kicker: '04  VALUE IN ACTION  /  DAY 01',
    title: '발견한 가치를 일상에서 검증하기',
    coreValueLabel: '나의 핵심 가치'
  };

  window.REFLECTION_QUESTIONS = [
    { id: 'r1', no: 1, label: '가장 자연스럽게 실천한 가치는 무엇인가요?' },
    { id: 'r2', no: 2, label: '중요하다고 생각했지만 실천하기 어려웠던 가치는 무엇인가요?' },
    { id: 'r3', no: 3, label: '나의 원씽 문장에서 수정하고 싶은 부분이 있나요?' }
  ];

  window.REFLECTION_TEXT = {
    kicker: 'WEEKLY REFLECTION',
    title: '한 주의 가치 리플렉션',
    sessionLine: '다음 회차: 2026.12.23  |  SESSION 03 — EXECUTE',
    oneThingLabel: 'My ONE Thing — 수정하고 싶은 문장 (선택)',
    submitNotice: '제출: 12월 23일 오전 10시까지 개인 카카오톡으로 전체 워크북 제출. 민감한 내용은 생략할 수 있으며, 코칭 목적으로만 활용합니다.',
    sessionDate: '2026-12-23',
    bannerMinDays: 5,
    bannerText: '이번 주 기록을 마쳤어요. 한 주의 가치 리플렉션을 해보세요',
    bannerGo: '리플렉션 하기',
    bannerClose: '닫기',
    appNotice: '리플렉션은 개인 기록입니다. 제출은 이 앱이 아니라 카카오톡으로 직접 하며, 이 앱은 내용을 어디에도 전송하지 않습니다.'
  };

  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var ENTRY_KEYS = ['coreValue', 'q1', 'q2', 'q3', 'q4', 'q5'];
  var REFLECTION_KEYS = ['r1', 'r2', 'r3', 'oneThing'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function dateToStr(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function isPlainObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function isValidDate(date) {
    if (typeof date !== 'string') return false;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!m) return false;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1) return false;
    var dt = new Date(y, mo - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d;
  }

  function today() {
    return dateToStr(new Date());
  }

  function last7Days() {
    var now = new Date();
    var list = [];
    for (var i = 0; i < 7; i++) {
      // 매번 로컬 연/월/일로 새로 생성 (DST·월 경계 안전)
      list.push(dateToStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)));
    }
    return list;
  }

  var WINDOW_SPAN = 7; // 오늘 기준 앞뒤 일수
  var WINDOW_SIZE = WINDOW_SPAN * 2 + 1; // 15

  // 오늘 기준 +7일(미래) ~ -7일(과거), 내림차순(최신순) 15개
  function windowDays() {
    var now = new Date();
    var list = [];
    for (var i = WINDOW_SPAN; i >= -WINDOW_SPAN; i--) {
      list.push(dateToStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));
    }
    return list;
  }

  function isEditable(date) {
    return isValidDate(date) && windowDays().indexOf(date) !== -1;
  }

  // 'YYYY-MM-DD' 문자열은 사전순 비교가 날짜순과 일치
  function isFuture(date) {
    return isValidDate(date) && date > today();
  }

  function formatKorean(date) {
    if (!isValidDate(date)) return '';
    var p = date.split('-');
    var dt = new Date(+p[0], +p[1] - 1, +p[2]);
    return p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일 (' + WEEKDAYS[dt.getDay()] + ')';
  }

  function anyNonBlank(obj, keys) {
    if (!isPlainObject(obj)) return false;
    for (var i = 0; i < keys.length; i++) {
      var v = obj[keys[i]];
      if (typeof v === 'string' && v.trim() !== '') return true;
    }
    return false;
  }

  function hasContent(entry) { return anyNonBlank(entry, ENTRY_KEYS); }
  function hasReflectionContent(entry) { return anyNonBlank(entry, REFLECTION_KEYS); }

  function nowIso() {
    var d = new Date();
    var off = -d.getTimezoneOffset();
    var sign = off >= 0 ? '+' : '-';
    off = Math.abs(off);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) +
      sign + pad(Math.floor(off / 60)) + ':' + pad(off % 60);
  }

  function readKey(key) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return {};
      var data = JSON.parse(raw);
      return isPlainObject(data) ? data : {};
    } catch (e) {
      return {};
    }
  }

  function writeKey(key, obj) {
    try {
      window.localStorage.setItem(key, JSON.stringify(obj));
      return true;
    } catch (e) {
      return false;
    }
  }

  function has(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }

  function normalize(src, keys) {
    var e = isPlainObject(src) ? src : {};
    var out = {};
    keys.forEach(function (k) { out[k] = typeof e[k] === 'string' ? e[k] : ''; });
    return out;
  }

  function normalizeStored(src, keys) {
    var out = normalize(src, keys);
    out.updatedAt = isPlainObject(src) && typeof src.updatedAt === 'string' ? src.updatedAt : '';
    return out;
  }

  /* 기록 */
  function get(date) {
    if (!isValidDate(date)) return null;
    var all = readKey(STORAGE_KEY);
    return has(all, date) && isPlainObject(all[date]) ? normalizeStored(all[date], ENTRY_KEYS) : null;
  }

  function save(date, entry) {
    if (!isValidDate(date)) return false;
    var all = readKey(STORAGE_KEY);
    var e = normalize(entry, ENTRY_KEYS);
    e.updatedAt = nowIso();
    all[date] = e;
    return writeKey(STORAGE_KEY, all);
  }

  function remove(date) {
    if (!isValidDate(date)) return false;
    var all = readKey(STORAGE_KEY);
    if (!has(all, date)) return true;
    delete all[date];
    return writeKey(STORAGE_KEY, all);
  }

  function recordedCount() {
    var all = readKey(STORAGE_KEY);
    return windowDays().filter(function (d) { return hasContent(all[d]); }).length;
  }

  /* 리플렉션 */
  function getReflection(periodKey) {
    if (!isValidDate(periodKey)) return null;
    var all = readKey(REFLECTION_KEY);
    if (!has(all, periodKey) || !isPlainObject(all[periodKey])) return null;
    return normalizeStored(all[periodKey], REFLECTION_KEYS);
  }

  function saveReflection(periodKey, entry) {
    if (!isValidDate(periodKey)) return false;
    var e = normalize(entry, REFLECTION_KEYS);
    if (!hasReflectionContent(e)) return false;
    e.updatedAt = nowIso();
    var all = readKey(REFLECTION_KEY);
    all[periodKey] = e;
    return writeKey(REFLECTION_KEY, all);
  }

  function removeReflection(periodKey) {
    if (!isValidDate(periodKey)) return false;
    var all = readKey(REFLECTION_KEY);
    if (!has(all, periodKey)) return true;
    delete all[periodKey];
    return writeKey(REFLECTION_KEY, all);
  }

  function reflectionPeriodKey() {
    return window.REFLECTION_TEXT.sessionDate;
  }

  // 호출마다 재계산(캐시 금지). 기록 키는 읽기만 한다.
  function reflectionBannerStatus() {
    var all = readKey(STORAGE_KEY);
    var t = today();
    var recordedDays = Object.keys(all).filter(function (d) {
      return isValidDate(d) && d <= t && hasContent(all[d]);
    }).length;
    var threshold = window.REFLECTION_TEXT.bannerMinDays;
    var saved = hasReflectionContent(getReflection(reflectionPeriodKey()));
    return {
      show: recordedDays >= threshold && !saved,
      recordedDays: recordedDays,
      threshold: threshold,
      saved: saved
    };
  }

  window.ValueStore = {
    getAll: function () { return readKey(STORAGE_KEY); },
    get: get,
    save: save,
    remove: remove,
    today: today,
    last7Days: last7Days,
    windowDays: windowDays,
    windowSize: function () { return WINDOW_SIZE; },
    isFuture: isFuture,
    isEditable: isEditable,
    isValidDate: isValidDate,
    formatKorean: formatKorean,
    hasContent: hasContent,
    recordedCount: recordedCount,

    getReflection: getReflection,
    saveReflection: saveReflection,
    removeReflection: removeReflection,
    hasReflectionContent: hasReflectionContent,
    reflectionPeriodKey: reflectionPeriodKey,
    reflectionBannerStatus: reflectionBannerStatus
  };

  /* 공통 UI 헬퍼 */
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // el(tag, attrs, children)
  //  attrs: class/className, text(=textContent), on* 함수(이벤트), 불리언, 그 외 setAttribute
  //  children: Node | 문자열(텍스트 노드) | 배열
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === undefined || v === null || v === false) return;
        if (k === 'class' || k === 'className') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      });
    }
    (function append(c) {
      if (c === undefined || c === null || c === false) return;
      if (Array.isArray(c)) { c.forEach(append); return; }
      node.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
    })(children);
    return node;
  }

  window.ValueUI = { el: el, escapeHtml: escapeHtml };
})();
