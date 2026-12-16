# 지침 WB: 화면 A 「오늘의 기록」

먼저 `value-in-action/agent-common.md`, `spec.md`(2항 화면 A·배너, 3항, 4항)를 읽는다. WA(공통 기반)는 완료되어 있다. 실제 구현된 `js/storage.js`·`js/app.js`·`css/common.css`·`index.html`을 읽고 그 이름·동작에 맞춘다.

## 수정 범위 (이 파일만 생성)
- `value-in-action/css/today.css`
- `value-in-action/js/today.js`
- 그 외 금지(daily-observe 읽기 전용). 다른 Work가 병렬 진행 중.

## 원본 (복제 후 수정)
`daily-observe/js/today.js`, `daily-observe/css/today.css`

## 구현 요구 (daily-observe 화면 A와 동일 기능 + 변경점)
- `window.Screens.today = { render(container, params) }`(IIFE). 전역은 `ValueStore`/`ValueUI`/`QUESTIONS`/`HEADER_TEXT` 사용.
- 날짜·핵심 가치 줄: 이미지 형식 재현 `2026 년 12 월 18 일  |  나의 핵심 가치: [입력]` — 날짜는 `<input type="date">`(min=오늘-7일, max=오늘+7일, 변경 시 `App.go('#/today?date=...')`, 미저장 변경 있으면 confirm), 날짜 옆에 `ValueStore.formatKorean` 문구 표시, `나의 핵심 가치` 라벨(`HEADER_TEXT.coreValueLabel`)+한 줄 입력 칸. 모바일은 두 줄(날짜 / 핵심 가치).
- 진행 표시 `N/15일 기록`(`recordedCount()`, `windowSize()`), 미래 날짜 선택 시 "미래 날짜의 기록입니다" 배지, 기존 기록 있으면 "수정 중" 표시. 범위 밖 `?date=`는 오늘로 대체하고 안내 후 `location.replace`로 `#/today` 정리(히스토리 오염 방지).
- Q1~Q5: `QUESTIONS`를 순회해 굵은 질문(번호 `Q1.` 표기) + 여러 줄 `<textarea>`(label 연결, 줄 쓰기 밑줄 스타일, 16px 이상, 최소 높이). **점수 버튼·점수 로직 전부 삭제**(q4도 서술형 textarea).
- 저장: `hasContent`가 false면 "하나 이상 입력해 주세요" 안내(`role="alert"` 또는 status), 성공 `role="status"` "저장되었습니다", 실패 `role="alert"`. 같은 날짜 재저장은 덮어쓰기, 입력값 유지.
- 리플렉션 배너: 컨테이너 최상단 슬롯 1개를 두고 `window.ReflectionBanner.create()`(부재 시 생략, try/catch)를 렌더 직후와 **저장 성공 직후** 재평가해 교체·삽입(중복 금지).
- 하단 안내(저장 위치) 중복 출력 금지(index.html에 있음). 사용자 입력은 `.value`/`textContent`/`ValueUI.el`만.
- today.css: `.today-*` 접두사, 흰 배경·남색·파란 톤(확정 색상), 375px 가로 스크롤 없음.

## 완료 기준
코드 검토와 계약 대조, 읽기 전용 브라우저 확인(렌더·375px 레이아웃). **localStorage 쓰기 금지**(저장 동작은 코드 검토로 확인하고 Review가 실행 검증). 서버 중지 금지.
