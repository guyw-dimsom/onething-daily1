# 지침 WE: 내보내기 txt/json 모듈

먼저 `value-in-action/agent-common.md`, `spec.md`(5항 `export.js` 변경 설명·파일명 규칙, 8항 11번)를 읽는다. WA는 완료되어 있다. 실제 `js/storage.js`를 읽고 맞춘다.

## 수정 범위 (이 파일만 생성)
- `value-in-action/js/export.js`
- 그 외 금지(daily-observe 읽기 전용). 다른 Work가 병렬 진행 중.

## 원본 (복제 후 수정)
`daily-observe/js/export.js` 및 그 근거 명세 `daily-observe/spec.md` 9.1~9.7

## 구현 요구
- `window.ValueExport = { rangeDays(), hasAny(all, days), buildText(all, days, now), buildJson(all, days, now), fileName(days, ext), download(fileName, mime, content) → boolean }` — daily-observe `DailyExport`와 동일 시그니처·동작에서 아래만 변경:
  - 전역: `DailyStore`→`ValueStore`, 앱 식별 `app: "value-in-action"`, `storageKey: "valueInAction.v1"`.
  - 파일명 `value-in-action_YYYY-MM-DD_YYYY-MM-DD.<ext>`.
  - **점수 삭제**: q4는 서술형(질문 `QUESTIONS`의 q4 라벨) — "점수 미선택"·"N점" 처리 삭제. 엔트리에 `coreValue` 추가: txt는 날짜 아래 `나의 핵심 가치: ...`(비면 `(답변 없음)`), json `entries[date]`에 `coreValue` 포함.
  - txt 제목/헤더는 `HEADER_TEXT`(kicker/title) 사용. 질문 문구는 `QUESTIONS` 참조(원문 일치). 빈 답변 "(답변 없음)", 기록 없는 날 "(기록 없음)", 여러 줄 답변 들여쓰기 규칙은 daily-observe와 동일.
  - 범위: 오늘-6일~오늘, 오래된 날→오늘 순서, 예정일·8일 전 이상 제외. **리플렉션은 포함하지 않는다.**
  - `download()`: Blob + `<a download>`, txt(mime `text/plain`)에만 UTF-8 BOM, json은 BOM 없음, `revokeObjectURL` 지연 해제, 성공 true/실패 false.
- 생성 함수는 DOM·localStorage 비의존 순수 함수(인자만 사용), 값이 손상(객체 아님·문자열 아님)이어도 예외 없음. 사용자 입력은 그대로 문자열화(HTML 삽입 없음).

## 완료 기준
순수 함수이므로 브라우저 콘솔(`http://localhost:8100/value-in-action/`, `preview_start` 재사용)에서 **메모리 데이터를 인자로 직접 넘겨** `buildText`/`buildJson`/`fileName`/`rangeDays`/`hasAny`를 검증(핵심 가치 포함, 점수 문구 없음, 특수문자·여러 줄·이모지, 손상 값, 빈 데이터, 월 경계). **localStorage 쓰기 금지.** 서버 중지 금지.
