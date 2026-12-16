/* Value in Action - 화면 D: 주간 리플렉션 (#/reflection) + 공용 배너 생성 함수 */
(function () {
  'use strict';

  window.Screens = window.Screens || {};

  var DISMISS_KEY = 'valueInAction.reflectionBannerDismissed';
  var el = function (tag, attrs, children) { return window.ValueUI.el(tag, attrs, children); };

  /* ---------- 배너 ---------- */
  function isDismissed(periodKey) {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === periodKey;
    } catch (e) {
      return false;
    }
  }

  function createBanner() {
    var status;
    try { status = window.ValueStore.reflectionBannerStatus(); } catch (e) { return null; }
    if (!status || !status.show) return null;
    var periodKey = window.ValueStore.reflectionPeriodKey();
    if (isDismissed(periodKey)) return null;

    var T = window.REFLECTION_TEXT;
    var banner = el('div', { class: 'reflect-banner', role: 'region', 'aria-label': '주간 리플렉션 안내' }, [
      el('p', { class: 'reflect-banner-msg', text: T.bannerText }),
      el('div', { class: 'reflect-banner-actions' }, [
        el('a', { class: 'btn btn-primary reflect-banner-link', href: '#/reflection', text: T.bannerGo }),
        el('button', {
          type: 'button',
          class: 'btn btn-ghost reflect-banner-close',
          onclick: function () {
            try { window.sessionStorage.setItem(DISMISS_KEY, periodKey); } catch (e) { /* 현재 DOM에서만 제거 */ }
            if (banner.parentNode) banner.parentNode.removeChild(banner);
          }
        }, T.bannerClose)
      ])
    ]);
    return banner;
  }

  window.ReflectionBanner = { create: createBanner };

  /* ---------- 화면 D ---------- */
  function imageSupported() {
    var R = window.ValueReflectionImage;
    if (!R || typeof R.isSupported !== 'function') return false;
    try { return !!R.isSupported(); } catch (e) { return false; }
  }

  function render(container) {
    var T = window.REFLECTION_TEXT;
    var periodKey = window.ValueStore.reflectionPeriodKey();
    var saved = window.ValueStore.getReflection(periodKey);
    if (saved && !window.ValueStore.hasReflectionContent(saved)) saved = null;

    var fields = window.REFLECTION_QUESTIONS.map(function (q) { return { id: q.id, no: q.no, label: q.label }; });

    var textareas = {};
    function makeTextarea(id, name, rows) {
      var ta = el('textarea', { id: id, class: 'reflect-textarea', rows: String(rows), name: name });
      ta.value = saved && typeof saved[name] === 'string' ? saved[name] : '';
      textareas[name] = ta;
      return ta;
    }

    var qBlocks = fields.map(function (q) {
      var id = 'reflect-' + q.id;
      return el('div', { class: 'reflect-q' }, [
        el('label', { class: 'reflect-q-label', for: id }, [
          el('span', { class: 'reflect-q-no', text: 'Q' + q.no + '.' }),
          el('span', { class: 'reflect-q-text', text: q.label })
        ]),
        makeTextarea(id, q.id, 4)
      ]);
    });

    var oneBlock = el('div', { class: 'reflect-q reflect-one' }, [
      el('label', { class: 'reflect-q-label', for: 'reflect-oneThing' }, [
        el('span', { class: 'reflect-q-text', text: T.oneThingLabel })
      ]),
      makeTextarea('reflect-oneThing', 'oneThing', 3)
    ]);

    var statusEl = el('p', { class: 'reflect-msg reflect-msg-ok', role: 'status' });
    var alertEl = el('p', { class: 'reflect-msg reflect-msg-error', role: 'alert' });
    function setMsg(ok, text) {
      statusEl.textContent = ok ? text : '';
      alertEl.textContent = ok ? '' : text;
    }

    function readInputs() {
      return {
        r1: textareas.r1.value,
        r2: textareas.r2.value,
        r3: textareas.r3.value,
        oneThing: textareas.oneThing.value
      };
    }

    var busy = false;
    var saveBtn, delBtn, imgBtn;
    function setBusy(b) {
      busy = b;
      [saveBtn, delBtn, imgBtn].forEach(function (btn) { if (btn) btn.disabled = b; });
    }

    saveBtn = el('button', {
      type: 'button', class: 'btn btn-primary reflect-save',
      onclick: function () {
        if (busy) return;
        var answers = readInputs();
        if (!window.ValueStore.hasReflectionContent(answers)) {
          setMsg(false, '질문에 하나 이상 답해 주세요.');
          return;
        }
        var ok = false;
        try { ok = window.ValueStore.saveReflection(periodKey, answers); } catch (e) { ok = false; }
        if (ok) {
          delBtn.hidden = false;
          setMsg(true, '저장되었습니다');
        } else {
          setMsg(false, '저장하지 못했습니다. 입력한 내용은 그대로 남아 있습니다. 잠시 후 다시 시도해 주세요.');
        }
      }
    }, '저장');

    delBtn = el('button', {
      type: 'button', class: 'btn btn-danger reflect-delete',
      onclick: function () {
        if (busy) return;
        if (!window.ValueStore.getReflection(periodKey)) { delBtn.hidden = true; return; }
        var ok = window.confirm('저장한 리플렉션을 삭제할까요?\n삭제한 답변은 되돌릴 수 없습니다.');
        if (!ok) return;
        var done = false;
        try { done = window.ValueStore.removeReflection(periodKey); } catch (e) { done = false; }
        if (done) {
          window.App.go('#/reflection');
        } else {
          setMsg(false, '리플렉션을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.');
        }
      }
    }, '리플렉션 삭제');
    delBtn.hidden = !saved;

    var IMG_FAIL = '이미지를 만들지 못했습니다. 다른 브라우저에서 다시 시도해 주세요.';
    function imageFail() {
      setBusy(false);
      setMsg(false, IMG_FAIL);
    }

    imgBtn = el('button', {
      type: 'button', class: 'btn btn-ghost reflect-image',
      onclick: function () {
        if (busy) return;
        var entry = window.ValueStore.getReflection(periodKey);
        if (!entry || !window.ValueStore.hasReflectionContent(entry)) {
          setMsg(false, '먼저 저장해 주세요');
          return;
        }
        var cur = readInputs();
        if (cur.r1 !== entry.r1 || cur.r2 !== entry.r2 || cur.r3 !== entry.r3 || cur.oneThing !== entry.oneThing) {
          setMsg(false, '먼저 저장해 주세요');
          return;
        }
        var R = window.ValueReflectionImage;
        setBusy(true);
        setMsg(true, '이미지를 만드는 중…');
        try {
          Promise.resolve(R.render(entry, new Date())).then(function (blobs) {
            if (!blobs || !blobs.length) throw new Error('empty');
            var names = R.fileNames(periodKey, blobs.length);
            return Promise.resolve(R.save(blobs, names)).then(function (okSave) {
              if (!okSave) throw new Error('save failed');
              setBusy(false);
              var msg = '이미지 ' + blobs.length + '장을 내려받았습니다 (' + names.join(', ') + ')';
              if (blobs.length >= 2) msg += ' 여러 파일 다운로드를 허용해야 모두 저장됩니다.';
              setMsg(true, msg);
            });
          }).catch(function (e) {
            if (window.console && console.error) console.error(e);
            imageFail();
          });
        } catch (e) {
          if (window.console && console.error) console.error(e);
          imageFail();
        }
      }
    }, '이미지(PNG)로 받기');
    if (!imageSupported()) imgBtn.hidden = true;

    container.appendChild(el('section', { class: 'reflect' }, [
      el('div', { class: 'reflect-head' }, [
        el('p', { class: 'reflect-kicker', text: T.kicker }),
        el('h2', { class: 'reflect-title', text: T.title }),
        el('hr', { class: 'blue-rule' }),
        el('p', { class: 'reflect-session', text: T.sessionLine })
      ]),
      el('div', { class: 'reflect-questions' }, qBlocks),
      oneBlock,
      el('p', { class: 'reflect-submit-notice', text: T.submitNotice }),
      el('p', { class: 'reflect-app-notice', text: T.appNotice }),
      el('div', { class: 'reflect-actions' }, [saveBtn, delBtn, imgBtn]),
      statusEl,
      alertEl
    ]));
  }

  window.Screens.reflection = { render: render };
})();
