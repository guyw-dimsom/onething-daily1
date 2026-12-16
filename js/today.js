/* Value in Action - 화면 A: 오늘의 기록 (#/today) */
(function () {
  'use strict';

  window.Screens = window.Screens || {};

  var el = window.ValueUI.el;
  var Store = window.ValueStore;

  var RANGE_MSG = '오늘 기준 앞뒤 7일까지 작성할 수 있습니다. 오늘 날짜로 이동했습니다.';
  var pendingNotice = ''; // 범위 밖 date로 진입해 주소를 정리한 뒤 한 번 보여줄 안내

  function render(container, params) {
    var query = (params && params.query) || {};
    if (query.date && !Store.isEditable(query.date)) {
      // 범위 밖 날짜: 안내를 남기고 주소를 #/today 로 정리(히스토리 오염 방지: replace)
      pendingNotice = RANGE_MSG;
      window.location.replace(window.location.href.split('#')[0] + '#/today');
      return;
    }
    var initialNotice = pendingNotice;
    pendingNotice = '';
    var date = query.date ? query.date : Store.today();
    var days = Store.windowDays();
    var total = Store.windowSize();
    var minDate = days[days.length - 1];
    var maxDate = days[0];

    var existing = Store.get(date);
    var values = { coreValue: '', q1: '', q2: '', q3: '', q4: '', q5: '' };
    if (existing) {
      Object.keys(values).forEach(function (k) {
        if (typeof existing[k] === 'string') values[k] = existing[k];
      });
    }

    var fields = {};      // coreValue, q1.. -> 입력 요소
    var isExisting = !!existing;
    var baseline = '';
    var KEYS = ['coreValue', 'q1', 'q2', 'q3', 'q4', 'q5'];

    /* ---------- 상태 헬퍼 ---------- */
    function collect() {
      var o = {};
      KEYS.forEach(function (k) { o[k] = fields[k].value; });
      return o;
    }
    function snapshot() { return JSON.stringify(collect()); }
    function isDirty() { return snapshot() !== baseline; }

    /* ---------- 메시지 ---------- */
    var statusBox = el('div', { class: 'today-message', role: 'status', 'aria-live': 'polite' });
    var errorBox = el('div', { class: 'today-message is-error', role: 'alert' });

    function showMessage(kind, text) {
      statusBox.textContent = '';
      errorBox.textContent = '';
      statusBox.className = 'today-message';
      errorBox.className = 'today-message is-error';
      if (kind === 'ok') {
        statusBox.textContent = text;
        statusBox.className = 'today-message is-ok is-visible';
      } else if (kind === 'error') {
        errorBox.textContent = text;
        errorBox.className = 'today-message is-error is-visible';
      }
    }
    function clearMessage() { showMessage('none', ''); }

    /* ---------- 날짜 · 핵심 가치 줄 ---------- */
    var dateInput = el('input', {
      type: 'date',
      id: 'today-date',
      class: 'today-date-input',
      min: minDate,
      max: maxDate
    });
    dateInput.value = date;

    dateInput.addEventListener('change', function () {
      var v = dateInput.value;
      if (!v || !Store.isEditable(v)) {
        dateInput.value = date; // 범위 밖/빈 값은 되돌림
        showMessage('error', '오늘 기준 앞뒤 7일까지 작성할 수 있습니다.');
        return;
      }
      if (v === date) return;
      if (isDirty() && !window.confirm('저장하지 않은 내용이 있습니다. 날짜를 바꾸면 입력한 내용이 사라집니다. 계속할까요?')) {
        dateInput.value = date;
        return;
      }
      window.App.go('#/today?date=' + encodeURIComponent(v));
    });

    var coreInput = el('input', {
      type: 'text',
      id: 'today-coreValue',
      class: 'today-core-input',
      autocomplete: 'off'
    });
    coreInput.value = values.coreValue;
    coreInput.addEventListener('input', clearMessage);
    fields.coreValue = coreInput;

    var editBadge = el('span', { class: 'today-badge', text: '수정 중' });
    var progressText = el('span', { class: 'today-progress-text' });
    var progressBar = el('span', { class: 'today-progress-bar', 'aria-hidden': 'true' });

    function updateProgress() {
      var n = Store.recordedCount();
      progressText.textContent = n + '/' + total + '일 기록';
      progressBar.textContent = '';
      for (var i = 0; i < total; i++) {
        progressBar.appendChild(el('span', { class: 'today-progress-seg' + (i < n ? ' is-done' : '') }));
      }
    }
    function updateBadge() { editBadge.hidden = !isExisting; }

    var header = el('section', { class: 'today-head', 'aria-label': '기록 날짜와 나의 핵심 가치' }, [
      el('div', { class: 'today-line' }, [
        el('div', { class: 'today-date-wrap' }, [
          el('label', { class: 'visually-hidden', for: 'today-date', text: '기록 날짜' }),
          dateInput,
          el('span', { class: 'today-date-korean', text: Store.formatKorean(date) })
        ]),
        el('span', { class: 'today-sep', 'aria-hidden': 'true', text: '|' }),
        el('div', { class: 'today-core-wrap' }, [
          el('label', { class: 'today-core-label', for: 'today-coreValue', text: window.HEADER_TEXT.coreValueLabel + ':' }),
          coreInput
        ])
      ]),
      el('div', { class: 'today-meta' }, [
        editBadge,
        Store.isFuture(date) ? el('span', { class: 'today-badge is-future', text: '미래 날짜의 기록입니다' }) : null,
        el('div', { class: 'today-progress', role: 'group', 'aria-label': '앞뒤 7일 기록 진행' }, [
          progressText,
          progressBar
        ])
      ])
    ]);

    /* ---------- 질문 ---------- */
    var cards = window.QUESTIONS.map(function (q) {
      var id = 'today-' + q.id;
      var ta = el('textarea', { id: id, class: 'today-textarea', rows: 3 });
      ta.value = values[q.id] || '';
      ta.addEventListener('input', clearMessage);
      fields[q.id] = ta;
      return el('section', { class: 'today-q', 'data-q': q.id }, [
        el('label', { class: 'today-q-label', for: id, text: 'Q' + q.no + '. ' + q.label }),
        ta
      ]);
    });

    /* ---------- 저장 ---------- */
    var saveBtn = el('button', { type: 'button', class: 'btn btn-primary today-save', text: '저장하기' });
    saveBtn.addEventListener('click', function () {
      var entry = collect();
      if (!Store.hasContent(entry)) {
        showMessage('error', '하나 이상 입력해 주세요.');
        return;
      }
      var ok = Store.save(date, entry);
      if (!ok) {
        showMessage('error', '저장하지 못했습니다. 브라우저의 저장 공간 설정을 확인한 뒤 다시 시도해 주세요.');
        return;
      }
      baseline = snapshot();
      isExisting = true;
      updateBadge();
      updateProgress();
      showMessage('ok', '저장되었습니다.');
      refreshBanner();
    });

    var form = el('form', { class: 'today-form', novalidate: true }, [
      cards,
      el('div', { class: 'today-actions' }, [saveBtn]),
      statusBox,
      errorBox
    ]);
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    /* ---------- 리플렉션 배너 (없으면 생략, 중복 금지) ---------- */
    var bannerSlot = el('div', { class: 'today-banner-slot' });
    function refreshBanner() {
      var node = null;
      try {
        if (window.ReflectionBanner && typeof window.ReflectionBanner.create === 'function') {
          node = window.ReflectionBanner.create();
        }
      } catch (e) { node = null; }
      bannerSlot.textContent = '';
      if (node && node.nodeType === 1) bannerSlot.appendChild(node);
    }

    /* ---------- 조립 ---------- */
    container.appendChild(el('div', { class: 'today' }, [bannerSlot, header, form]));
    refreshBanner();
    baseline = snapshot();
    updateBadge();
    updateProgress();
    if (initialNotice) showMessage('error', initialNotice);
  }

  window.Screens.today = { render: render };
})();
