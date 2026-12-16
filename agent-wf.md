# 지침 WF: 7일 기록 이미지(PNG) 모듈

먼저 `value-in-action/agent-common.md`, `spec.md`(5항 `export-image.js` 변경 설명, 8항 7·11번)를 읽는다. WA는 완료되어 있다. 실제 `js/storage.js`, `js/export.js`(WE가 동시에 작성 중이면 계약만)를 참조한다.

## 수정 범위 (이 파일만 생성)
- `value-in-action/js/export-image.js`
- 그 외 금지(daily-observe 읽기 전용). 다른 Work가 병렬 진행 중.

## 원본 (복제 후 수정)
`daily-observe/js/export-image.js` 및 근거 명세 `daily-observe/spec.md` 9.8

## 구현 요구
- `window.ValueExportImage = { isSupported(), paginate(all, days, opts), render(all, days, now, opts) → Promise<Blob[]>, fileNames(days, count), save(blobs, names) → Promise<boolean> }` — daily-observe `DailyExportImage`와 동일 시그니처·분할 알고리즘·줄바꿈 규칙(`measureText`, 한글 글자 단위, 영문 단어 단위, `Array.from`)·옵션 기본값 `{width:1080, scale:1, maxPageHeight:12000, maxDaysPerPage:4}`·순차 저장(약 300ms)을 유지하고 아래만 변경:
  - 전역 `ValueStore`·`ValueExport`(`rangeDays`, `hasAny`, `fileName`), 질문은 `QUESTIONS`, `ValueExport`가 없어도 방어 처리.
  - **디자인 톤**: 흰 배경 `#FFFFFF`, 제목·질문 남색 `#1F3864`, 구분선 파랑 `#4F81BD`, 본문 `#333333`, 보조 회색 `#5F5F5F`, 카드 테두리 연회색 `#C9CED6`(베이지·골드 제거). 헤더 제목은 `HEADER_TEXT.kicker`(작은 글씨)+`HEADER_TEXT.title`(굵게), 기간 "시작일 ~ 종료일 (7일 중 N일 기록)", 여러 장이면 "n/N".
  - **카드**: 날짜 카드 상단에 날짜와 **나의 핵심 가치**(`HEADER_TEXT.coreValueLabel`: 값, 비면 "(작성하지 않음)") 표기, **점수 배지·"N점" 삭제**, q4는 서술형 답변으로 다른 질문과 동일 처리. 빈 답변 "(답변 없음)", 기록 없는 날 "기록 없음" 최소 카드.
  - **푸터**: `window.FOOTER_TEXT`가 없으면(기본) 푸터 생략(있으면 28px 가운데).
  - 파일명: `ValueExport.fileName(days,'png')` 기준 `value-in-action_시작일_종료일.png`, 2장 이상이면 `_1`, `_2`(확장자 앞). `ValueExport`가 없으면 자체 생성.
  - 범위·분할: 오늘-6일~오늘(7일), 카드는 쪼개지 않고 한 장 최대 4일·12000px, 단일 카드가 넘으면 질문 단위→줄 단위 분할, 이어지는 조각 날짜 옆 "(이어짐)". 리플렉션은 포함하지 않는다.
- 사용자 데이터는 `fillText`로만 그린다. 외부 이미지·폰트·네트워크 금지, `document.fonts.ready` 대기(없으면 즉시), canvas는 `width=0`으로 해제. 사용한 `toBlob` 미지원 시 `toDataURL` 변환 폴백.

## 완료 기준
브라우저 콘솔(`http://localhost:8100/value-in-action/`)에서 **메모리 데이터를 인자로 넘겨** `render` 검증: PNG 시그니처(89 50 4E 47), 폭 1080·높이 ≤12000, 7일 샘플이 2장 이상으로 분할되는지, 긴 답변·이모지·특수문자·핵심 가치 표시, 점수 문구 없음, 기록 없는 날, 빈 데이터. 결과 PNG를 `Image`로 화면에 띄워 스크린샷으로 한글 깨짐·레이아웃 확인(DOM 임시 삽입은 확인 후 제거). **localStorage 쓰기 금지.** 서버 중지 금지.
