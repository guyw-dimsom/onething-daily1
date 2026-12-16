# 지침 WD: 화면 C 「기록 상세」

먼저 `value-in-action/agent-common.md`, `spec.md`(2항 화면 C, 3항)를 읽는다. WA는 완료되어 있다. 실제 `js/storage.js`·`app.js`·`css/common.css`를 읽고 맞춘다.

## 수정 범위 (이 파일만 생성)
- `value-in-action/css/detail.css`
- `value-in-action/js/detail.js`
- 그 외 금지(daily-observe 읽기 전용). 다른 Work가 병렬 진행 중.

## 원본 (복제 후 수정)
`daily-observe/js/detail.js`, `daily-observe/css/detail.css`

## 구현 요구 (daily-observe 화면 C와 동일 기능 + 변경점)
- `window.Screens.detail = { render(container, params) }`(IIFE), `params.date`는 `YYYY-MM-DD`.
- 기록 없음: "해당 날짜의 기록이 없습니다." + 「목록으로」(`#/history`) + 편집 가능 날짜면 「이 날짜 기록하기」. 오류를 던지지 않는다.
- 기록 있음: 날짜(`formatKorean`), **나의 핵심 가치**(`HEADER_TEXT.coreValueLabel` 라벨, 비면 "(작성하지 않음)"), `QUESTIONS` 5개를 번호 `Q1.`~`Q5.`·질문·답변으로 읽기 전용 표시. 빈 답변은 흐린 "(작성하지 않음)", `white-space: pre-wrap`, `overflow-wrap:anywhere`. **점수 표시("N / 10") 삭제** — q4는 서술형 답변 그대로. 미래 날짜 기록은 "예정" 표시.
- 버튼: 수정(`isEditable`일 때만 활성 → `App.go('#/today?date=...')`, 아니면 비활성+"오늘 기준 앞뒤 7일 기록만 수정할 수 있습니다."), 삭제(confirm → `ValueStore.remove`, true면 `#/history`, false면 `role=alert` 오류), 목록으로.
- 사용자 입력은 `textContent`/`ValueUI.el`만. `.detail-*` 접두사 CSS, 흰 배경·남색·파란 톤(확정 색상), 375px 가로 스크롤 없음.

## 완료 기준
코드 검토와 계약 대조, 읽기 전용 브라우저 확인(없는 날짜 화면). **localStorage 쓰기 금지.** 서버 중지 금지.
