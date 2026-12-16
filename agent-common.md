# 공통 지침 (모든 value-in-action Work 서브에이전트 공통, 각자 전용 지침 파일과 함께 읽는다)

## 프로젝트
- 폴더 `C:\Users\구영우\Desktop\claude\value-in-action\` 에 독립 정적 웹앱을 만든다. 기획서 `value-in-action/spec.md`(승인 완료, 8항 열린 질문 **권장안 전부 승인**)가 기준이다.
- 기반 코드: `C:\Users\구영우\Desktop\claude\daily-observe\` (읽기 전용 참고·복제 원본, **절대 수정 금지**). 해당하는 daily-observe 파일을 읽고 value-in-action 쪽에 복제·수정하여 작성한다.
- 외부 라이브러리·ES module·서버·네트워크 요청 금지. `file://` 더블클릭 실행 호환(일반 `<script>`만 사용).
- 사용자 입력은 `textContent`/`.value`/`fillText`만 사용, `innerHTML`에 사용자 값 삽입 금지.
- 한국어 UI. 모바일 우선, 375px 가로 스크롤 없음, 터치 44px 이상, 입력 16px 이상.

## 이름 규약 (daily-observe와 전역 이름이 겹치지 않게 변경, spec 5항)
- `DailyStore`→`ValueStore`, `DailyExport`→`ValueExport`, `DailyExportImage`→`ValueExportImage`, `DailyUI`→`ValueUI`
- 리플렉션: `ReflectionBanner`, `ValueReflectionImage`, `Screens.reflection`
- 저장 키: `valueInAction.v1`(기록), `valueInAction.reflection.v1`(리플렉션). `dailyObserve.*` 키는 읽거나 쓰지 않는다. sessionStorage 배너 닫기 키: `valueInAction.reflectionBannerDismissed`
- 같은 origin(localhost:8100)에서 daily-observe 앱도 쓰이므로 CSS 클래스 접두사(`.today-*`, `.history-*`, `.detail-*`, `.reflect-*`)는 각 앱의 css에만 로드되어 충돌 없음(별도 페이지). 전역 변수 이름만 위 규약대로.

## 데이터·상수 계약 (spec 3항, WA가 `js/storage.js`에 구현. 다른 Work는 이 계약만 믿고 작업)
- 기록 엔트리: `{ coreValue, q1, q2, q3, q4, q5, updatedAt }` 전부 문자열(점수 없음). **q4는 숫자가 아니라 "오늘 충분히 충족되지 못한 핵심 가치는 무엇인가요?" 서술형 문자열이다.**
- `window.QUESTIONS = [{id:'q1',no:1,type:'text',label:'오늘 나의 핵심 가치 중 무엇을 실천했나요?'}, {id:'q2',... '그 행동은 내가 원해서 선택한 것인가요, 해야 하기 때문에 한 것인가요?'}, {id:'q3', ... '그 행동을 하고 난 뒤 어떤 감정을 느꼈나요?'}, {id:'q4', ... '오늘 충분히 충족되지 못한 핵심 가치는 무엇인가요?'}, {id:'q5', ... '내일 나의 핵심 가치를 위해 어떤 작은 선택을 할 수 있나요?'}]`
- `window.HEADER_TEXT = { kicker:'04  VALUE IN ACTION  /  DAY 01', title:'발견한 가치를 일상에서 검증하기', coreValueLabel:'나의 핵심 가치' }`
- `window.REFLECTION_QUESTIONS = [{id:'r1',no:1,label:'가장 자연스럽게 실천한 가치는 무엇인가요?'},{id:'r2',no:2,label:'중요하다고 생각했지만 실천하기 어려웠던 가치는 무엇인가요?'},{id:'r3',no:3,label:'나의 원씽 문장에서 수정하고 싶은 부분이 있나요?'}]`
- `window.REFLECTION_TEXT = { kicker:'WEEKLY REFLECTION', title:'한 주의 가치 리플렉션', sessionLine:'다음 회차: 2026.12.23  |  SESSION 03 — EXECUTE', oneThingLabel:'My ONE Thing — 수정하고 싶은 문장 (선택)', submitNotice:'제출: 12월 23일 오전 10시까지 개인 카카오톡으로 전체 워크북 제출. 민감한 내용은 생략할 수 있으며, 코칭 목적으로만 활용합니다.', sessionDate:'2026-12-23', bannerMinDays:5, bannerText:'이번 주 기록을 마쳤어요. 한 주의 가치 리플렉션을 해보세요', bannerGo:'리플렉션 하기', bannerClose:'닫기', appNotice:'리플렉션은 개인 기록입니다. 제출은 이 앱이 아니라 카카오톡으로 직접 하며, 이 앱은 내용을 어디에도 전송하지 않습니다.' }`
- **`window.FOOTER_TEXT`는 정의하지 않는다**(열린 질문 10 권장안: 하단 고정 문구 없음). 이미지·화면 모듈은 `FOOTER_TEXT` 부재를 정상으로 처리(푸터 생략).
- `window.ValueStore`: `getAll() get(date) save(date, entry) remove(date) today() last7Days() windowDays() windowSize() isFuture(date) isEditable(date) isValidDate(date) formatKorean(date) hasContent(entry) recordedCount()` + 리플렉션 `getReflection(periodKey) saveReflection(periodKey, entry) removeReflection(periodKey) hasReflectionContent(entry) reflectionPeriodKey() reflectionBannerStatus()`. 의미·반환값은 spec 3항 및 daily-observe `storage.js` 대응 함수와 동일(`last7Days()`=오늘 포함 지난 7일 최신순, `windowDays()`=오늘 +7~-7일 15개 내림차순, `isEditable`=windowDays 포함 여부).
- `window.ValueUI = { el(tag, attrs, children), escapeHtml(s) }`(daily-observe `DailyUI`와 동일 동작)
- `window.App.go(hash)`, 화면 모듈 `window.Screens.today|history|detail|reflection = { render(container, params) }`
  - 라우트: `#/today`(+`?date=YYYY-MM-DD`, `params.query.date`), `#/history`, `#/day/YYYY-MM-DD`(`params.date`), `#/reflection`
- 디자인 색상(**확정**, spec 4항의 임시값 대체 — 사용자가 제공한 워크시트 이미지에서 확인): 배경 `#FFFFFF`, 제목·질문 짙은 남색 `#1F3864`, 구분선·포인트 파랑 `#4F81BD`, 답변 입력 밑줄·질문 하단선 짙은 남색 `#1F3864`, 본문 `#222222`, 보조 회색 `#5F5F5F`, 연회색 줄 `#C9CED6`. 폰트 스택 `Pretendard`,`Noto Sans KR`,`Malgun Gothic`,`Apple SD Gothic Neo`,sans-serif. 제목(`발견한 가치를 일상에서 검증하기`, `한 주의 가치 리플렉션`)은 큰 굵은 글씨, 소제목은 작은 굵은 글씨+넓은 자간.

## 테스트 환경 주의 (병렬 작업 중!)
- 정적 서버: `.claude/launch.json`의 `daily-observe` 항목(포트 8100)이 저장소 루트를 서빙한다. 앱은 `http://localhost:8100/value-in-action/` 에서 열린다. 필요하면 `preview_start`로 띄운다(이미 떠 있으면 재사용). **서버를 중지하지 않는다**(다른 Work가 같이 쓴다. 중지는 메인이 한다).
- 병렬 Work들이 **같은 브라우저 origin의 localStorage를 공유**한다. 따라서 **localStorage·sessionStorage에 쓰기(테스트 데이터 저장) 금지.** 순수 함수·메모리 데이터(인자로 직접 전달)·읽기 전용 확인만 한다. WA가 끝난 뒤 시작하므로 `ValueStore` 등 공통 모듈은 이미 있다. 통합 동작 확인은 Review가 한다.
- 이 PC에는 node/python이 없다. 확인하지 못한 부분은 솔직히 "미확인"으로 보고한다.

## 보고
끝나면 구현 내용, 계약과 다른 점(있다면), 검증 결과(확인 못 한 것 포함), 범위 밖 파일에서 발견한 문제를 짧게 보고한다. **자기 지침 파일에 적힌 파일만 수정한다.**
