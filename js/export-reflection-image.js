/* Value in Action - 주간 리플렉션 이미지(PNG) 생성 모듈 (전역 스크립트, ES module 아님)
   <canvas> 직접 그리기, 사용자 데이터는 fillText로만 출력, 외부 요청 없음.
   줄바꿈·Blob 저장 알고리즘은 daily-observe export-image.js를 복제(다른 모듈에 의존하지 않음) */
(function () {
  'use strict';

  var DEFAULT_QUESTIONS = [
    { id: 'r1', no: 1, label: '가장 자연스럽게 실천한 가치는 무엇인가요?' },
    { id: 'r2', no: 2, label: '중요하다고 생각했지만 실천하기 어려웠던 가치는 무엇인가요?' },
    { id: 'r3', no: 3, label: '나의 원씽 문장에서 수정하고 싶은 부분이 있나요?' }
  ];
  var DEFAULT_TEXT = {
    kicker: 'WEEKLY REFLECTION',
    title: '한 주의 가치 리플렉션',
    sessionLine: '다음 회차: 2026.12.23  |  SESSION 03 — EXECUTE',
    oneThingLabel: 'My ONE Thing — 수정하고 싶은 문장 (선택)',
    submitNotice: '제출: 12월 23일 오전 10시까지 개인 카카오톡으로 전체 워크북 제출. 민감한 내용은 생략할 수 있으며, 코칭 목적으로만 활용합니다.',
    sessionDate: '2026-12-23'
  };
  var FAMILY = '"Pretendard","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  var DEFAULT_OPTS = { width: 1080, scale: 1, maxPageHeight: 12000 };
  var C = { bg: '#FFFFFF', navy: '#1F3864', blue: '#4F81BD', text: '#333333', muted: '#5F5F5F', line: '#C9CED6' };

  // 레이아웃 상수 (논리 px)
  var MX = 56, MY = 64;
  var KICKER_H = 32, KICKER_GAP = 8, TITLE_H = 70, TITLE_GAP = 6, SESS_LH = 44, SESS_GAP = 20, RULE_H = 4;
  var AFTER_HEAD = 40;                 // 구분선 아래 간격
  var LABEL_LH = 44, ANS_LH = 54, CONT_H = 40, NOTICE_LH = 38, FOOT_LH = 42;
  var UL_GAP = 12, UL_H = 2, UL_AFTER = 14; // 질문 아래 밑줄 영역
  var BLOCK_GAP = 36, NOTICE_GAP = 40;

  function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

  function texts() {
    var t = isPlainObject(window.REFLECTION_TEXT) ? window.REFLECTION_TEXT : {};
    var o = {};
    Object.keys(DEFAULT_TEXT).forEach(function (k) {
      o[k] = (typeof t[k] === 'string' && t[k] !== '') ? t[k] : DEFAULT_TEXT[k];
    });
    return o;
  }
  function questions() {
    return Array.isArray(window.REFLECTION_QUESTIONS) && window.REFLECTION_QUESTIONS.length
      ? window.REFLECTION_QUESTIONS : DEFAULT_QUESTIONS;
  }
  function footerText() {
    return typeof window.FOOTER_TEXT === 'string' && window.FOOTER_TEXT ? window.FOOTER_TEXT : '';
  }
  function str(v) { return typeof v === 'string' ? v : ''; }
  function normOpts(opts) {
    var o = {};
    var src = isPlainObject(opts) ? opts : {};
    Object.keys(DEFAULT_OPTS).forEach(function (k) {
      var v = src[k];
      o[k] = (typeof v === 'number' && isFinite(v) && v > 0) ? v : DEFAULT_OPTS[k];
    });
    return o;
  }

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function releaseCanvas(c) {
    try { if (c) { c.width = 0; c.height = 0; } } catch (e) { /* 무시 */ }
  }
  function setFont(ctx, size, bold) {
    ctx.font = (bold ? 'bold ' : '') + size + 'px ' + FAMILY;
  }

  /* ---------- 줄바꿈 ---------- */
  var CJK_RE = /[ᄀ-ᇿ　-〿㄰-㆏㐀-䶿一-鿿가-힯豈-﫿＀-￯]/;

  function tokenize(p) {
    var chars = Array.from(p);
    var toks = [];
    var run = '';
    chars.forEach(function (ch) {
      if (/\s/.test(ch)) {
        if (run) { toks.push({ t: run, sp: false }); run = ''; }
        toks.push({ t: ch, sp: true });
      } else if (CJK_RE.test(ch)) {
        if (run) { toks.push({ t: run, sp: false }); run = ''; }
        toks.push({ t: ch, sp: false });
      } else {
        run += ch;
      }
    });
    if (run) toks.push({ t: run, sp: false });
    return toks;
  }

  function wrapPara(ctx, p, maxW) {
    if (p === '') return [''];
    var lines = [];
    var cur = '';
    function w(s) { return ctx.measureText(s).width; }
    function pushCur() { lines.push(cur.replace(/\s+$/, '')); cur = ''; }
    tokenize(p).forEach(function (tok) {
      if (tok.sp) {
        if (cur === '' && lines.length > 0) return;
        cur += tok.t;
        return;
      }
      if (w(cur + tok.t) <= maxW) { cur += tok.t; return; }
      if (cur.trim() !== '') pushCur();
      if (w(cur + tok.t) <= maxW) { cur += tok.t; return; }
      Array.from(tok.t).forEach(function (ch) {
        if (w(cur + ch) <= maxW || cur.trim() === '') cur += ch;
        else { pushCur(); cur = ch; }
      });
    });
    lines.push(cur.replace(/\s+$/, ''));
    return lines;
  }

  function wrapText(ctx, text, maxW) {
    var paras = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    paras.forEach(function (p) { out = out.concat(wrapPara(ctx, p, maxW)); });
    return out;
  }

  /* ---------- 모델·높이 ---------- */
  // piece: { labelLines, labelEnd, ansLines, muted, cont }
  function pieceHeight(p) {
    var h = (p.cont ? CONT_H : 0) + p.labelLines.length * LABEL_LH;
    if (p.labelEnd && p.labelLines.length) h += UL_GAP + UL_H + UL_AFTER;
    return h + p.ansLines.length * ANS_LH;
  }

  function buildBlocks(entry, ctx, innerW) {
    var e = isPlainObject(entry) ? entry : {};
    var t = texts();
    var list = [];
    questions().forEach(function (q) {
      list.push({ label: 'Q' + q.no + '. ' + q.label, value: str(e[q.id]) });
    });
    list.push({ label: t.oneThingLabel, value: str(e.oneThing) });
    return list.map(function (b) {
      setFont(ctx, 32, true);
      var labelLines = wrapText(ctx, b.label, innerW);
      var empty = b.value.trim() === '';
      setFont(ctx, 34, false);
      var ansLines = wrapText(ctx, empty ? '(답변 없음)' : b.value, innerW);
      return { labelLines: labelLines, labelEnd: true, ansLines: ansLines, muted: empty, cont: false };
    });
  }

  // 단일 블록이 cap을 넘을 때: 줄 단위 분할, 다음 조각 상단 (이어짐)
  function splitBlock(b, cap) {
    var pieces = [];
    function fresh(cont) { return { labelLines: [], labelEnd: false, ansLines: [], muted: b.muted, cont: cont }; }
    var cur = fresh(false);
    function close() { pieces.push(cur); cur = fresh(true); }
    var seq = [];
    b.labelLines.forEach(function (l, i) { seq.push({ label: true, line: l, last: i === b.labelLines.length - 1 }); });
    b.ansLines.forEach(function (l) { seq.push({ label: false, line: l, last: false }); });
    seq.forEach(function (s) {
      var trial = { labelLines: cur.labelLines.slice(), labelEnd: cur.labelEnd, ansLines: cur.ansLines.slice(), muted: cur.muted, cont: cur.cont };
      if (s.label) { trial.labelLines.push(s.line); if (s.last) trial.labelEnd = true; } else trial.ansLines.push(s.line);
      var used = cur.labelLines.length + cur.ansLines.length;
      if (pieceHeight(trial) > cap && used > 0) {
        close();
        if (s.label) { cur.labelLines.push(s.line); if (s.last) cur.labelEnd = true; } else cur.ansLines.push(s.line);
      } else {
        cur = trial;
      }
    });
    if (cur.labelLines.length || cur.ansLines.length || !pieces.length) pieces.push(cur);
    return pieces;
  }

  /* ---------- 페이지 분할 ---------- */
  function paginateWith(ctx, entry, o) {
    var t = texts();
    var W = o.width;
    var innerW = W - 2 * MX;
    var maxLogical = o.maxPageHeight / o.scale;

    setFont(ctx, 30, false);
    var sessLines = wrapText(ctx, t.sessionLine, innerW - 140);
    var headH = KICKER_H + KICKER_GAP + TITLE_H + TITLE_GAP + sessLines.length * SESS_LH + SESS_GAP + RULE_H;
    var top = MY + headH + AFTER_HEAD;

    setFont(ctx, 26, false);
    var noticeLines = wrapText(ctx, t.submitNotice, innerW);
    var foot = footerText();
    var footLines = [];
    if (foot) { setFont(ctx, 28, false); footLines = wrapText(ctx, foot, innerW); }
    var tailH = NOTICE_GAP + noticeLines.length * NOTICE_LH + (footLines.length ? NOTICE_GAP + footLines.length * FOOT_LH : 0);

    var cap = Math.max(200, maxLogical - top - MY);
    var flat = [];
    buildBlocks(entry, ctx, innerW).forEach(function (b) {
      b.height = pieceHeight(b);
      if (b.height > cap) splitBlock(b, cap).forEach(function (p) { p.height = pieceHeight(p); flat.push(p); });
      else flat.push(b);
    });

    var pages = [];
    var cur = null;
    function contentH(ps) {
      var s = 0;
      ps.forEach(function (p, i) { s += p.height + (i > 0 ? BLOCK_GAP : 0); });
      return s;
    }
    function open() { cur = { pieces: [] }; pages.push(cur); }
    flat.forEach(function (p) {
      if (!cur) open();
      if (cur.pieces.length && top + contentH(cur.pieces) + BLOCK_GAP + p.height + MY > maxLogical) open();
      cur.pieces.push(p);
    });
    if (!pages.length) open();
    // 마지막 장에 안내문(·푸터)이 안 들어가면 마지막 블록을 다음 장으로 옮긴다
    var last = pages[pages.length - 1];
    if (top + contentH(last.pieces) + tailH + MY > maxLogical) {
      if (last.pieces.length > 1) {
        var moved = last.pieces.pop();
        pages.push({ pieces: [moved] });
      } else {
        pages.push({ pieces: [] });
      }
    }

    pages.forEach(function (p, i) {
      var isLast = i === pages.length - 1;
      p.index = i + 1;
      p.total = pages.length;
      p.sessLines = sessLines;
      p.headH = headH;
      p.top = top;
      p.noticeLines = isLast ? noticeLines : [];
      p.footLines = isLast ? footLines : [];
      var h = top + contentH(p.pieces) + MY;
      if (isLast) h += (p.pieces.length ? 0 : 0) + tailH - (p.pieces.length ? 0 : NOTICE_GAP);
      p.height = Math.ceil(h);
    });
    return pages;
  }

  function paginate(entry, opts) {
    var o = normOpts(opts);
    var c = makeCanvas(1, 1);
    try {
      var ctx = c.getContext('2d');
      if (!ctx) throw new Error('canvas 2d unsupported');
      return paginateWith(ctx, entry, o);
    } finally {
      releaseCanvas(c);
    }
  }

  /* ---------- 그리기 ---------- */
  function drawSpaced(ctx, text, x, y, spacing) {
    var cx = x;
    Array.from(text).forEach(function (ch) {
      ctx.fillText(ch, cx, y);
      cx += ctx.measureText(ch).width + spacing;
    });
  }

  function drawPage(ctx, page, o) {
    var t = texts();
    var W = o.width;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, W, page.height);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    var y = MY;
    setFont(ctx, 24, true);
    ctx.fillStyle = C.navy;
    drawSpaced(ctx, t.kicker, MX, y + KICKER_H / 2, 5);
    y += KICKER_H + KICKER_GAP;

    var size = 56;
    setFont(ctx, size, true);
    while (size > 36 && ctx.measureText(t.title).width > W - 2 * MX) { size -= 2; setFont(ctx, size, true); }
    ctx.fillStyle = C.navy;
    ctx.fillText(t.title, MX, y + TITLE_H / 2);
    y += TITLE_H + TITLE_GAP;

    setFont(ctx, 30, false);
    ctx.fillStyle = C.muted;
    page.sessLines.forEach(function (line, i) {
      if (line !== '') ctx.fillText(line, MX, y + i * SESS_LH + SESS_LH / 2);
    });
    if (page.total > 1) {
      setFont(ctx, 30, true);
      ctx.fillStyle = C.navy;
      ctx.textAlign = 'right';
      ctx.fillText(page.index + '/' + page.total, W - MX, y + SESS_LH / 2);
      ctx.textAlign = 'left';
    }
    y += page.sessLines.length * SESS_LH + SESS_GAP;
    ctx.fillStyle = C.blue;
    ctx.fillRect(MX, y, W - 2 * MX, RULE_H);
    y += RULE_H + AFTER_HEAD;

    page.pieces.forEach(function (p, i) {
      if (i > 0) y += BLOCK_GAP;
      if (p.cont) {
        setFont(ctx, 28, false);
        ctx.fillStyle = C.muted;
        ctx.fillText('(이어짐)', MX, y + CONT_H / 2);
        y += CONT_H;
      }
      setFont(ctx, 32, true);
      ctx.fillStyle = C.navy;
      p.labelLines.forEach(function (line) {
        if (line !== '') ctx.fillText(line, MX, y + LABEL_LH / 2);
        y += LABEL_LH;
      });
      if (p.labelEnd && p.labelLines.length) {
        ctx.fillStyle = C.navy;
        ctx.fillRect(MX, y + UL_GAP, W - 2 * MX, UL_H);
        y += UL_GAP + UL_H + UL_AFTER;
      }
      setFont(ctx, 34, false);
      ctx.fillStyle = p.muted ? C.muted : C.text;
      p.ansLines.forEach(function (line) {
        if (line !== '') ctx.fillText(line, MX, y + ANS_LH / 2);
        y += ANS_LH;
      });
    });

    if (page.noticeLines.length) {
      y += page.pieces.length ? NOTICE_GAP : 0;
      setFont(ctx, 26, false);
      ctx.fillStyle = C.muted;
      page.noticeLines.forEach(function (line) {
        if (line !== '') ctx.fillText(line, MX, y + NOTICE_LH / 2);
        y += NOTICE_LH;
      });
    }
    if (page.footLines.length) {
      y += NOTICE_GAP;
      setFont(ctx, 28, false);
      ctx.fillStyle = C.navy;
      ctx.textAlign = 'center';
      page.footLines.forEach(function (line) {
        if (line !== '') ctx.fillText(line, W / 2, y + FOOT_LH / 2);
        y += FOOT_LH;
      });
      ctx.textAlign = 'left';
    }
  }

  /* ---------- Blob 변환·저장 ---------- */
  function dataUrlToBlob(url) {
    var parts = String(url).split(',');
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: 'image/png' });
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      function fallback() {
        try { resolve(dataUrlToBlob(canvas.toDataURL('image/png'))); } catch (e) { reject(e); }
      }
      if (typeof canvas.toBlob === 'function') {
        try {
          canvas.toBlob(function (b) { if (b) resolve(b); else fallback(); }, 'image/png');
        } catch (e) { fallback(); }
      } else {
        fallback();
      }
    });
  }

  function fontsReady() {
    try {
      if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
        return document.fonts.ready.then(function () {}, function () {});
      }
    } catch (e) { /* 즉시 진행 */ }
    return Promise.resolve();
  }

  function isSupported() {
    try {
      if (typeof Blob === 'undefined' || !window.URL || typeof window.URL.createObjectURL !== 'function') return false;
      var c = document.createElement('canvas');
      var ok = !!(c.getContext && c.getContext('2d'));
      releaseCanvas(c);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function render(entry, now, opts) {
    return fontsReady().then(function () {
      var o = normOpts(opts);
      var mc = makeCanvas(1, 1);
      var pages;
      try {
        var mctx = mc.getContext('2d');
        if (!mctx) throw new Error('canvas 2d unsupported');
        pages = paginateWith(mctx, entry, o);
      } finally {
        releaseCanvas(mc);
      }
      var blobs = [];
      return pages.reduce(function (chain, page) {
        return chain.then(function () {
          var canvas = makeCanvas(Math.round(o.width * o.scale), Math.ceil(page.height * o.scale));
          var ctx = canvas.getContext('2d');
          if (!ctx) { releaseCanvas(canvas); throw new Error('canvas 2d unsupported'); }
          ctx.scale(o.scale, o.scale);
          drawPage(ctx, page, o);
          return canvasToBlob(canvas).then(function (b) {
            releaseCanvas(canvas);
            blobs.push(b);
          }, function (err) {
            releaseCanvas(canvas);
            throw err;
          });
        });
      }, Promise.resolve()).then(function () { return blobs; });
    });
  }

  function fileNames(periodKey, count) {
    var key = typeof periodKey === 'string' ? periodKey.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) key = key.replace(/[^0-9A-Za-z_-]/g, '');
    if (!key) key = texts().sessionDate;
    var stem = 'value-in-action_reflection_' + key;
    var n = Math.floor(Number(count));
    if (!(n > 1)) return [stem + '.png'];
    var out = [];
    for (var i = 1; i <= n; i++) out.push(stem + '_' + i + '.png');
    return out;
  }

  function saveOne(blob, name) {
    var url = null;
    var a = null;
    try {
      url = window.URL.createObjectURL(blob);
      a = document.createElement('a');
      if (!('download' in a)) { window.URL.revokeObjectURL(url); return false; }
      a.href = url;
      a.download = String(name);
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      var u = url, el = a;
      setTimeout(function () {
        try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e1) { /* 무시 */ }
        try { window.URL.revokeObjectURL(u); } catch (e2) { /* 무시 */ }
      }, 1000);
      return true;
    } catch (e) {
      try { if (a && a.parentNode) a.parentNode.removeChild(a); } catch (e3) { /* 무시 */ }
      try { if (url) window.URL.revokeObjectURL(url); } catch (e4) { /* 무시 */ }
      return false;
    }
  }

  function save(blobs, names) {
    return new Promise(function (resolve) {
      try {
        if (!isSupported() || !Array.isArray(blobs) || !blobs.length) { resolve(false); return; }
        var i = 0;
        (function next() {
          if (i >= blobs.length) { resolve(true); return; }
          var name = (Array.isArray(names) && names[i]) ? names[i] : 'value-in-action_reflection_' + (i + 1) + '.png';
          if (!saveOne(blobs[i], name)) { resolve(false); return; }
          i++;
          if (i >= blobs.length) { resolve(true); return; }
          setTimeout(next, 300);
        })();
      } catch (e) {
        resolve(false);
      }
    });
  }

  window.ValueReflectionImage = {
    isSupported: isSupported,
    paginate: paginate,
    render: render,
    fileNames: fileNames,
    save: save
  };
})();
