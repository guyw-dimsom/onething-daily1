# 지침 WA: 공통 기반 (선행 작업)

먼저 `value-in-action/agent-common.md`와 `value-in-action/spec.md`(2·3·4·5·6항)를 읽는다.

## 수정 범위 (이 파일들만 생성·수정)
- `value-in-action/index.html`
- `value-in-action/css/common.css`
- `value-in-action/js/storage.js`
- `value-in-action/js/app.js`
- `value-in-action/spec.md` — **4항 색상 줄만** agent-common.md의 확정값으로 갱신(다른 부분 수정 금지)
- 그 외 파일 금지. daily-observe는 읽기만.

## 원본 (복제 후 수정)
`daily-observe/index.html`, `css/common.css`, `js/storage.js`, `js/app.js`

## 구현 요구
### js/storage.js
- `window.ValueStore`·`window.ValueUI`·상수(`QUESTIONS`, `HEADER_TEXT`, `REFLECTION_QUESTIONS`, `REFLECTION_TEXT`)를 agent-common.md 계약 그대로 구현. `FOOTER_TEXT`는 정의하지 않는다.
- 기록 저장 키 `valueInAction.v1`, 엔트리 `{coreValue,q1..q5,updatedAt}` 전부 문자열 정규화(문자열 아니면 `''`), 점수·`q4` 숫자 로직 **삭제**, `hasContent`는 coreValue·q1~q5 중 공백 제외 1개 이상. 손상 JSON·객체 아님·localStorage 예외는 `{}`/실패 처리(예외 던지지 않음). 7일 범위 검사는 `save`에서 하지 않음(화면이 `isEditable` 확인).
- 날짜 함수(`today`, `last7Days`, `windowDays`, `windowSize`=15, `isFuture`, `isEditable`, `isValidDate`, `formatKorean`, `recordedCount`)는 daily-observe 구현을 그대로 이식(로컬 시간대, 월·연 경계 안전).
- 리플렉션 API(spec 3항): 키 `valueInAction.reflection.v1`, 구조 `{ "<periodKey>": { r1, r2, r3, oneThing, updatedAt } }`. `getReflection`(없음·손상 null), `saveReflection(periodKey, entry)`(문자열 정규화, `hasReflectionContent` 아니면 false, `periodKey` 형식 검증, `updatedAt` 자동, 성공 true), `removeReflection`(없는 키도 true, 형식 오류 false), `hasReflectionContent`, `reflectionPeriodKey()`(= `REFLECTION_TEXT.sessionDate`), `reflectionBannerStatus()` → `{ show, recordedDays, threshold, saved }`: `recordedDays` = 오늘 **이하** 날짜 중 `hasContent`인 서로 다른 기록 날짜 수(예정일 제외), `threshold` = `REFLECTION_TEXT.bannerMinDays`(5), `saved` = 해당 `periodKey`에 `hasReflectionContent`인 저장본이 있음, `show` = `recordedDays >= threshold && !saved`. 호출마다 재계산(캐시 금지).
- 리플렉션은 `valueInAction.v1`을 읽기만 하고(배너 판단), 기록 데이터를 변경하지 않는다.

### js/app.js
- 라우트: `#/today`(기본, `?date=`), `#/history`, `#/day/YYYY-MM-DD`, `#/reflection`. 잘못된 해시·날짜 형식 오류는 `#/today`로 `location.replace`(주소 히스토리 오염 방지). `Screens.<name>` 미등록·`render` 예외 시 "화면을 불러올 수 없습니다." 안내. 탭 활성(`aria-current`): today→오늘 기록, history·day→7일 기록, reflection→주간 리플렉션. `window.App = { go }`.

### index.html
- `<title>`: `발견한 가치를 일상에서 검증하기`. 헤더: 소제목 `HEADER_TEXT.kicker`, 제목 `HEADER_TEXT.title`(HTML에 기본 문구를 넣고 app.js 시작 시 상수로 덮어써 원문 일치 보장), 파란 구분선. 하단 고정 문구 영역 **없음**(daily-observe의 footer 문구 삭제).
- 탭 3개: `오늘 기록`(`#/today`), `7일 기록`(`#/history`), `주간 리플렉션`(`#/reflection`), 375px에서 줄바꿈·가로 스크롤 없음(내부 `<style>` 최소 처리 가능).
- `storage-notice`: "기록은 이 브라우저에만 저장되며, 브라우저 데이터를 삭제하면 사라질 수 있습니다. 「7일 기록」 화면에서 다운로드로 백업할 수 있습니다." (daily-observe와 동일 취지)
- CSS link: `common.css`, `today.css`, `history.css`, `detail.css`, `reflection.css`. 스크립트 순서: `storage.js` → `app.js` → `export.js` → `export-image.js` → `export-reflection-image.js` → `reflection.js` → `today.js` → `history.js` → `detail.js`. 아직 없는 파일 404는 허용(다른 Work가 만든다).
- `<script>`·`<link>`는 단순 태그, 외부 리소스 금지.

### css/common.css
- 확정 색상 변수(`--bg --navy --blue --text --muted --line`), 워드 문서 느낌의 단순한 단 구성(카드 그림자 최소화), 헤더(소제목 작은 굵은 글씨+넓은 자간, 제목 굵게 크게, 파란 구분선), 탭, 버튼(`.btn .btn-primary .btn-danger .btn-ghost`), `.card`, 포커스 표시, `visually-hidden`, 최대 폭 640px 중앙 정렬. 베이지·골드 톤 흔적 제거.

## 완료 기준
- 코드 검토 + 브라우저 콘솔로 읽기 전용 확인(`http://localhost:8100/value-in-action/`): 상수 문구 원문 일치, 15일 `windowDays()`, 리플렉션 API는 **localStorage에 쓰지 않는 방식**(함수 단위 검증은 메모리에서 불가하므로, 불가피하면 쓰기 테스트 후 즉시 해당 키만 삭제하되 WA는 선행 작업이라 다른 Work와 겹치지 않음 — 이 규칙은 WA에만 허용). 끝나면 테스트 키를 모두 정리. 서버는 중지하지 않는다(메인이 중지).
- 보고에 실제 노출한 전역 이름과 시그니처 목록을 포함.
