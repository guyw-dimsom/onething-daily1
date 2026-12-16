/* Value in Action - 화면 B: 7일 기록 목록 */
(function () {
  'use strict';

  window.Screens = window.Screens || {};

  var el = function (tag, attrs, children) { return window.ValueUI.el(tag, attrs, children); };

  function oneLine(v) {
    return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  }

  function headNodes(date, isToday) {
    var head = [el('span', { class: 'history-date', text: ValueStore.formatKorean(date) })];
    if (isToday) head.push(el('span', { class: 'history-badge', text: '오늘' }));
    else if (ValueStore.isFuture(date)) head.push(el('span', { class: 'history-badge history-badge--future', text: '예정' }));
    return head;
  }

  function filledCard(date, entry, isToday) {
    var core = oneLine(entry && entry.coreValue);
    var preview = oneLine(entry && entry.q1);
    var label = (window.HEADER_TEXT && window.HEADER_TEXT.coreValueLabel) || '나의 핵심 가치';

    return el('a', {
      class: 'history-card history-card--filled' + (isToday ? ' is-today' : ''),
      href: '#/day/' + date
    }, [
      el('div', { class: 'history-card-head' }, headNodes(date, isToday)),
      el('p', { class: 'history-core' + (core ? '' : ' is-empty') }, [
        el('span', { class: 'history-core-label', text: label }),
        el('span', { class: 'history-core-value', text: core || '입력 없음' })
      ]),
      el('p', {
        class: 'history-preview' + (preview ? '' : ' is-empty'),
        text: preview || '질문 1 답변 없음'
      })
    ]);
  }

  function emptyCard(date, isToday) {
    var future = ValueStore.isFuture(date);

    return el('a', {
      class: 'history-card history-card--empty' + (isToday ? ' is-today' : ''),
      href: '#/today?date=' + date
    }, [
      el('div', { class: 'history-card-head' }, headNodes(date, isToday)),
      el('p', { class: 'history-none', text: '기록 없음' }),
      el('span', { class: 'history-go', text: future ? '미리 기록하기 ›' : '기록하러 가기 ›' })
    ]);
  }

  var NOTICE_TEXT = '오늘 포함 지난 7일의 기록을 내 기기에 파일로 저장합니다(예정일 기록은 제외). 파일은 내 기기에만 저장되고 업로드되지 않습니다. 리플렉션은 포함되지 않으며 「주간 리플렉션」 탭에서 따로 받습니다.';
  var NO_DATA_TEXT = '내려받을 기록이 없습니다';
  var FAIL_TEXT = '다운로드에 실패했습니다. 브라우저의 다운로드 차단 여부와 설정을 확인해 주세요.';

  var IMG_NOTICE_TEXT = '이미지는 휴대폰 사진첩에서 볼 수 있도록 PNG로 저장됩니다. 기록이 많으면 여러 장으로 나뉩니다.';
  var IMG_BUSY_TEXT = '이미지를 만드는 중…';
  var IMG_FAIL_TEXT = '이미지를 만들지 못했습니다. 다른 브라우저에서 다시 시도해 주세요.';
  var IMG_MULTI_TEXT = '여러 파일 다운로드를 허용해야 모두 저장됩니다.';

  // 다운로드 영역 (window.ValueExport 가 없으면 null → 영역 전체 생략)
  function downloadSection(initialHasAny) {
    var ex = window.ValueExport;
    if (!ex || typeof ex.download !== 'function') return null;

    var statusEl = el('p', { class: 'history-dl-msg', role: 'status' });
    var alertEl = el('p', { class: 'history-dl-msg history-dl-msg--error', role: 'alert' });
    var btns = [];

    function setMsg(kind, text) {
      statusEl.textContent = kind === 'status' ? text : '';
      alertEl.textContent = kind === 'alert' ? text : '';
    }

    function run(ext, mime, builder) {
      try {
        // 클릭 시점에 최신 데이터로 재계산 (렌더 시점 캐시 금지)
        var days = ex.rangeDays();
        var all = ValueStore.getAll();
        if (!ex.hasAny(all, days)) {
          setMsg('alert', NO_DATA_TEXT);
          return;
        }
        var name = ex.fileName(days, ext);
        var content = builder(all, days, new Date());
        var ok = ex.download(name, mime, content);
        if (ok) setMsg('status', '파일을 내려받았습니다 (' + name + ')');
        else setMsg('alert', FAIL_TEXT);
      } catch (e) {
        setMsg('alert', FAIL_TEXT);
      }
    }

    btns.push(el('button', {
      type: 'button',
      class: 'btn btn-ghost history-dl-btn',
      disabled: !initialHasAny,
      text: '텍스트(.txt)로 받기',
      onclick: function () { run('txt', 'text/plain;charset=utf-8', ex.buildText); }
    }));
    btns.push(el('button', {
      type: 'button',
      class: 'btn btn-ghost history-dl-btn',
      disabled: !initialHasAny,
      text: 'JSON(.json)으로 받기',
      onclick: function () { run('json', 'application/json;charset=utf-8', ex.buildJson); }
    }));

    // 이미지(PNG) 버튼: ValueExportImage 부재·미지원이면 이 버튼과 안내문만 생략
    var imgSupported = false;
    try {
      var ei0 = window.ValueExportImage;
      imgSupported = !!(ei0 && typeof ei0.isSupported === 'function' && ei0.isSupported() &&
        typeof ei0.render === 'function' && typeof ei0.fileNames === 'function' && typeof ei0.save === 'function');
    } catch (e) { imgSupported = false; }

    var imgBusy = false;

    function setBusy(busy) {
      imgBusy = busy;
      btns.forEach(function (b) { b.disabled = busy ? true : !initialHasAny; });
    }

    function runImage() {
      if (imgBusy) return;
      var ei = window.ValueExportImage;
      var days, all, started = false;
      try {
        days = ex.rangeDays();
        all = ValueStore.getAll();
        if (!ex.hasAny(all, days)) {
          setMsg('alert', NO_DATA_TEXT);
          return;
        }
        setBusy(true);
        started = true;
        setMsg('status', IMG_BUSY_TEXT);
        Promise.resolve(ei.render(all, days, new Date())).then(function (blobs) {
          if (!blobs || !blobs.length) throw new Error('empty');
          var names = ei.fileNames(days, blobs.length);
          return Promise.resolve(ei.save(blobs, names)).then(function (ok) {
            if (!ok) throw new Error('save');
            var msg = '이미지 ' + blobs.length + '장을 내려받았습니다 (' + names.join(', ') + ')';
            if (blobs.length >= 2) msg += ' ' + IMG_MULTI_TEXT;
            setMsg('status', msg);
          });
        }).catch(function () {
          setMsg('alert', IMG_FAIL_TEXT);
        }).then(function () {
          setBusy(false);
        });
      } catch (e) {
        setMsg('alert', IMG_FAIL_TEXT);
        if (started) setBusy(false);
      }
    }

    if (imgSupported) {
      btns.push(el('button', {
        type: 'button',
        class: 'btn btn-ghost history-dl-btn history-dl-btn--image',
        disabled: !initialHasAny,
        text: '이미지(PNG)로 받기',
        onclick: runImage
      }));
    }

    return el('div', { class: 'history-download' }, [
      el('p', { class: 'history-dl-notice', text: NOTICE_TEXT }),
      imgSupported ? el('p', { class: 'history-dl-notice history-dl-notice--image', text: IMG_NOTICE_TEXT }) : null,
      el('div', { class: 'history-dl-actions' }, btns),
      initialHasAny ? null : el('p', { class: 'history-dl-empty', text: NO_DATA_TEXT }),
      statusEl,
      alertEl
    ]);
  }

  function render(container) {
    var days = ValueStore.windowDays();
    var all = ValueStore.getAll();
    var todayStr = ValueStore.today();

    var items = days.map(function (d) {
      var entry = Object.prototype.hasOwnProperty.call(all, d) ? all[d] : null;
      return { date: d, entry: entry, filled: ValueStore.hasContent(entry) };
    });
    var count = items.filter(function (it) { return it.filled; }).length;

    var root = el('section', { class: 'history', 'aria-label': '앞뒤 7일 기록' });

    // 리플렉션 배너: 최상단 (ReflectionBanner 가 없거나 오류면 생략)
    try {
      if (window.ReflectionBanner && typeof window.ReflectionBanner.create === 'function') {
        var banner = window.ReflectionBanner.create();
        if (banner && banner.nodeType === 1) root.appendChild(banner);
      }
    } catch (e) { /* 배너 오류는 화면에 영향 없음 */ }

    root.appendChild(el('p', { class: 'history-summary', role: 'status', text: count + '/' + ValueStore.windowSize() + '일 기록' }));

    var hasAny = false;
    try {
      hasAny = !!(window.ValueExport && window.ValueExport.hasAny(all, window.ValueExport.rangeDays()));
    } catch (e) { hasAny = false; }
    var dl = null;
    try { dl = downloadSection(hasAny); } catch (e) { dl = null; }
    if (dl) root.appendChild(dl);

    if (count === 0) {
      root.appendChild(el('div', { class: 'history-intro' }, [
        el('p', { class: 'history-intro-text', text: '아직 앞뒤 7일 동안 남긴 기록이 없습니다. 오늘 하루의 가치 실천을 기록해 보세요.' }),
        el('a', { class: 'btn btn-primary history-intro-btn', href: '#/today', text: '오늘 기록하기' })
      ]));
    }

    var list = el('ul', { class: 'history-list' });
    var todayItem = null;
    items.forEach(function (it) {
      var isToday = it.date === todayStr;
      var card = it.filled ? filledCard(it.date, it.entry, isToday) : emptyCard(it.date, isToday);
      var li = el('li', { class: 'history-item' }, card);
      if (isToday) todayItem = li;
      list.appendChild(li);
    });
    root.appendChild(list);

    container.appendChild(root);

    // app.js 가 렌더 직후 scrollTo(0,0)을 호출하므로 다음 틱으로 미룬다
    if (todayItem && typeof todayItem.scrollIntoView === 'function') {
      window.setTimeout(function () {
        if (!todayItem.isConnected) return;
        try { todayItem.scrollIntoView({ block: 'center' }); } catch (e) { /* 무시 */ }
      }, 0);
    }
  }

  window.Screens.history = { render: render };
})();
