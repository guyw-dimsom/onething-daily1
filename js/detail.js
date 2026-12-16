/* Value in Action - 화면 C: 기록 상세 (#/day/YYYY-MM-DD) */
(function () {
  'use strict';

  window.Screens = window.Screens || {};

  var el = function (tag, attrs, children) { return window.ValueUI.el(tag, attrs, children); };
  var EMPTY = '(작성하지 않음)';

  function buildAnswer(text) {
    if (typeof text === 'string' && text.trim() !== '') {
      return el('p', { class: 'detail-answer', text: text });
    }
    return el('p', { class: 'detail-answer detail-empty', text: EMPTY });
  }

  function renderEmpty(container, date) {
    var actions = [
      el('button', {
        type: 'button', class: 'btn btn-ghost',
        onclick: function () { App.go('#/history'); }
      }, '목록으로')
    ];
    var dateText = '';
    try {
      if (ValueStore.isValidDate(date)) dateText = ValueStore.formatKorean(date);
      if (ValueStore.isValidDate(date) && ValueStore.isEditable(date)) {
        actions.push(el('button', {
          type: 'button', class: 'btn btn-primary',
          onclick: function () { App.go('#/today?date=' + date); }
        }, '이 날짜 기록하기'));
      }
    } catch (e) { /* 오류를 던지지 않는다 */ }
    container.appendChild(el('section', { class: 'detail' }, [
      el('div', { class: 'card detail-notfound', role: 'status' }, [
        dateText ? el('p', { class: 'detail-date', text: dateText }) : null,
        el('p', { class: 'detail-notfound-msg', text: '해당 날짜의 기록이 없습니다.' })
      ]),
      el('div', { class: 'detail-actions' }, actions)
    ]));
  }

  function render(container, params) {
    var date = params && params.date;
    var entry = ValueStore.isValidDate(date) ? ValueStore.get(date) : null;
    if (!entry) { renderEmpty(container, date); return; }

    var editable = ValueStore.isEditable(date);
    var errorEl = el('p', { class: 'detail-error', role: 'alert', hidden: true });

    var coreValueItem = el('li', { class: 'card detail-item detail-core' }, [
      el('h3', { class: 'detail-core-label', text: HEADER_TEXT.coreValueLabel }),
      buildAnswer(entry.coreValue)
    ]);

    var items = QUESTIONS.map(function (q) {
      return el('li', { class: 'card detail-item' }, [
        el('div', { class: 'detail-q' }, [
          el('span', { class: 'detail-badge', text: 'Q' + q.no + '.' }),
          el('h3', { class: 'detail-q-text' }, [
            el('span', { class: 'visually-hidden', text: '질문 ' + q.no + '. ' }),
            q.label
          ])
        ]),
        buildAnswer(entry[q.id])
      ]);
    });
    items.unshift(coreValueItem);

    var editBtn = el('button', {
      type: 'button',
      class: 'btn btn-primary',
      disabled: !editable,
      'aria-describedby': editable ? null : 'detail-edit-note',
      onclick: function () { if (editable) App.go('#/today?date=' + date); }
    }, '수정');

    var delBtn = el('button', {
      type: 'button',
      class: 'btn btn-danger',
      onclick: function () {
        var ok = window.confirm(ValueStore.formatKorean(date) + ' 기록을 삭제할까요?\n삭제한 기록은 되돌릴 수 없습니다.');
        if (!ok) return;
        if (ValueStore.remove(date)) {
          App.go('#/history');
        } else {
          errorEl.textContent = '기록을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.';
          errorEl.hidden = false;
        }
      }
    }, '삭제');

    var backBtn = el('button', {
      type: 'button',
      class: 'btn btn-ghost',
      onclick: function () { App.go('#/history'); }
    }, '목록으로');

    var children = [
      el('h2', { class: 'detail-date', text: ValueStore.formatKorean(date) }),
      ValueStore.isFuture(date) ? el('p', { class: 'detail-note', text: '예정' }) : null,
      el('ol', { class: 'detail-list' }, items),
      errorEl,
      el('div', { class: 'detail-actions' }, [editBtn, delBtn, backBtn])
    ];
    if (!editable) {
      children.push(el('p', {
        id: 'detail-edit-note', class: 'detail-note',
        text: '오늘 기준 앞뒤 7일 기록만 수정할 수 있습니다.'
      }));
    }

    container.appendChild(el('section', { class: 'detail' }, children));
  }

  window.Screens.detail = { render: render };
})();
