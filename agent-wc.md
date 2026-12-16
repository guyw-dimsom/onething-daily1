# 지침 WC: 화면 B 「7일 기록」 목록 + 다운로드 버튼

먼저 `value-in-action/agent-common.md`, `spec.md`(2항 화면 B, 5항 `ValueExport`/`ValueExportImage` 계약, 7항)를 읽는다. WA는 완료되어 있다. 실제 `js/storage.js`·`app.js`·`css/common.css`를 읽고 맞춘다. `ValueExport`(WE)·`ValueExportImage`(WF)·`ReflectionBanner`(WG)는 **동시에 다른 Work가 작성 중**이므로 계약만 믿고 작업한다(없으면 방어).

## 수정 범위 (이 파일만 생성)
- `value-in-action/css/history.css`
- `value-in-action/js/history.js`
- 그 외 금지(daily-observe 읽기 전용).

## 원본 (복제 후 수정)
`daily-observe/js/history.js`, `daily-observe/css/history.css`

## 구현 요구 (daily-observe 화면 B와 동일 기능 + 변경점)
- `window.Screens.history = { render(container, params) }`(IIFE).
- 최상단: 리플렉션 배너(`window.ReflectionBanner.create()`가 HTMLElement면 삽입, 부재·예외 방어).
- 다운로드 영역: 안내문 + 3버튼 「텍스트(.txt)로 받기」「JSON(.json)으로 받기」「이미지(PNG)로 받기」. 안내문은 daily-observe 문구를 따르되 범위(오늘 포함 지난 7일, 예정일 제외)·"파일은 내 기기에만 저장되고 업로드되지 않습니다"·"리플렉션은 포함되지 않으며 `주간 리플렉션` 탭에서 따로 받습니다"를 반영. 기록 없으면 3버튼 비활성 + "내려받을 기록이 없습니다". 클릭 흐름·상태 안내(`role=status/alert`)·버튼 비활성·중복 방지·예외 처리는 daily-observe `history.js`와 동일하되 전역을 `ValueExport`·`ValueExportImage`로 바꾼다. 이미지 버튼은 모듈 부재·`isSupported()` false면 숨김. 2장 이상이면 "여러 파일 다운로드를 허용해야 모두 저장됩니다." 병기. txt/json mime: `text/plain;charset=utf-8`/`application/json;charset=utf-8`.
- 목록: `ValueStore.windowDays()` 15개 내림차순 카드. 카드 구성: 날짜(`formatKorean`), **나의 핵심 가치**, Q1 답변 한 줄 미리보기(말줄임, 비면 "질문 1 답변 없음"). **점수 배지·막대 전부 삭제.** 오늘/예정 배지, 미기록 날짜 "기록 없음" + 이동 링크(미래일 "미리 기록하기", 그 외 "기록하러 가기"), 기록 카드는 `<a href="#/day/날짜">`. 상단 요약 "N/15일 기록". 렌더 후 `setTimeout(0)`으로 오늘 카드 `scrollIntoView({block:'center'})`(존재·`isConnected` 확인).
- 사용자 입력은 `textContent`/`ValueUI.el`만. `.history-*` 접두사 CSS, 375px 가로 스크롤 없음, 버튼 줄바꿈.

## 완료 기준
코드 검토와 계약 대조, 읽기 전용 브라우저 확인(빈 상태 렌더). **localStorage 쓰기 금지.** 서버 중지 금지.
