# 지침 WH: 리플렉션 이미지(PNG) 모듈

먼저 `value-in-action/agent-common.md`, `spec.md`(5항 `export-reflection-image.js` 계약 전체, 7항 리플렉션 이미지 체크리스트, 8항 18·20·21번)를 읽는다. WA는 완료되어 있다. 실제 `js/storage.js`의 `REFLECTION_QUESTIONS`·`REFLECTION_TEXT`를 참조한다.

## 수정 범위 (이 파일만 생성)
- `value-in-action/js/export-reflection-image.js`
- 그 외 금지(daily-observe 읽기 전용). 다른 Work가 병렬 진행 중. `js/export-image.js`(WF가 작성 중)에 의존하지 않는다 — 알고리즘만 `daily-observe/js/export-image.js`에서 **복제**해 사용한다.

## 구현 요구
- `window.ValueReflectionImage = { isSupported(), paginate(entry, opts), render(entry, now, opts) → Promise<Blob[]>, fileNames(periodKey, count) → string[], save(blobs, names) → Promise<boolean> }` — spec 5항 계약 그대로.
- `opts` 기본값 `{ width:1080, scale:1, maxPageHeight:12000 }`. 입력 `entry = { r1, r2, r3, oneThing }`(문자열, 부재·비문자열은 빈 문자열 취급), 문구는 `window.REFLECTION_QUESTIONS`·`window.REFLECTION_TEXT`(부재 시 spec 2항 원문을 기본값으로 내장).
- 레이아웃(spec 5항, 논리 px 1배): 폭 1080·흰 배경 `#FFFFFF`, 좌우 여백 56·상하 64. 순서: 소제목 `kicker`(작은 글씨·넓은 자간·남색 굵게) → 제목 `title`(굵게 약 56px 남색 `#1F3864`) → `sessionLine`(약 30px 회색 `#5F5F5F`) → 파랑 `#4F81BD` 구분선 4px → Q1~Q3(`Q1.` 번호, 질문 굵게 약 32px 남색 + 답변 34px `#333333` 줄 높이 1.6, 질문 아래 남색 밑줄) → `oneThingLabel`(굵은 남색) + 답변(비면 "(답변 없음)" 회색) → `submitNotice`(약 26px 회색, 줄바꿈) → 푸터는 `window.FOOTER_TEXT`가 있을 때만(기본 생략). 여러 장이면 우측 `n/N`.
- 줄바꿈: `measureText` 기준, `\r\n`→`\n` 유지·빈 줄도 한 줄, 한글 글자 단위·영문 단어 단위·긴 단어 강제 분리, `Array.from` 문자 단위(서로게이트 쌍 분리 금지). 측정 패스로 높이를 확정한 뒤 그리기.
- 분할: 질문 블록(질문+답변)은 쪼개지 않고 12000px 초과 직전에 다음 장으로, 단일 블록이 한 장을 넘으면 줄 단위 분할 + 다음 장 상단 `(이어짐)`. 제출 안내문은 마지막 장 하단. 1장이면 `n/N` 생략.
- 파일명: `fileNames(periodKey, count)` → `value-in-action_reflection_YYYY-MM-DD.png`(periodKey 기준), 2장 이상이면 `..._1.png`, `..._2.png`. `save`: Blob URL + `<a download>` 후 revoke, 순차 약 300ms, 성공 true/실패 false. `isSupported()`: canvas 2d·Blob·`URL.createObjectURL` 확인.
- 생성: 측정 → 페이지별 `<canvas>` → `toBlob('image/png')`(미지원 시 `toDataURL` 변환), 사용자 입력은 `fillText`로만, 외부 이미지·폰트·네트워크 금지, `document.fonts.ready` 대기(없으면 즉시), canvas `width=0` 해제. 입력 4개 모두 비어도 예외 없이 생성(방어, 호출 화면이 사전에 막음).

## 완료 기준
브라우저 콘솔(`http://localhost:8100/value-in-action/`)에서 **메모리 데이터를 인자로 넘겨** 검증: PNG 시그니처, 폭 1080·높이 ≤12000, 짧은 답변 1장, 긴 답변으로 `maxPageHeight`를 줄여(예: 1500) 분할·`(이어짐)`·`n/N`, 한글·이모지·특수문자·여러 줄·빈 oneThing, 파일명, 빈 입력. 결과를 `Image`로 화면에 띄워 스크린샷으로 한글 깨짐·레이아웃·원문 문구 일치 확인(임시 DOM은 제거). **localStorage 쓰기 금지.** 서버 중지 금지.
