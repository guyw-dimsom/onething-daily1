# 지침 Review: value-in-action 통합 테스트

## 수정 범위
- 생성 허용: `value-in-action/review.md` 단 하나
- **소스 코드(html/css/js) 수정 금지.** 버그는 파일·줄·재현 절차·권장 수정으로 review.md에 기록.
- `daily-observe/` 이하는 읽기만.

## 배경
`value-in-action/spec.md`(승인 완료)의 **7항 테스트 체크리스트 전체**(DAY 01 기록·다운로드·데이터 분리·375px·XSS·손상 JSON·리플렉션·리플렉션 이미지)와 8항 결정(권장안 전부 승인)이 기준이다. `agent-common.md`의 이름 규약·상수 문구도 확인한다. 구현은 WA~WH 8개 서브에이전트가 만들었고, **모두 localStorage 쓰기 없이 코드 검토·읽기 전용·메모리 데이터 검증만 했다.** 저장·삭제·배너·실제 다운로드·화면 통합은 이번이 **첫 실행 검증**이다. 지금은 다른 Work가 없으므로 localStorage 쓰기 테스트가 가능하다(테스트 후 `valueInAction.*` 키만 정리, `dailyObserve.*` 키는 건드리지 않는다).

## 테스트 (내장 브라우저, 서버 `daily-observe` 항목(포트 8100, 저장소 루트 서빙)을 `preview_start`로 사용, 앱 URL `http://localhost:8100/value-in-action/`)
1. spec 7항 체크리스트를 항목별 PASS/FAIL/미검증으로 판정(근거 포함). 리플렉션·리플렉션 이미지 소항목 포함 전부.
2. **문구 원문 일치(글자 단위 대조)**: 소제목 `04  VALUE IN ACTION  /  DAY 01`, 제목 `발견한 가치를 일상에서 검증하기`, `나의 핵심 가치`, Q1~Q5, 리플렉션 소제목 `WEEKLY REFLECTION`, 제목 `한 주의 가치 리플렉션`, 회차 줄 `다음 회차: 2026.12.23  |  SESSION 03 — EXECUTE`, 리플렉션 Q1~Q3, `My ONE Thing — 수정하고 싶은 문장 (선택)`, 제출 안내문 `제출: 12월 23일 오전 10시까지 개인 카카오톡으로 전체 워크북 제출. 민감한 내용은 생략할 수 있으며, 코칭 목적으로만 활용합니다.` — 화면·상세·txt·PNG에서 확인. 질문 원문은 spec 1항·2항.
3. 화면 흐름: 기록 저장(핵심 가치만/Q1만/전부), 모두 비면 저장 불가, 새로고침 유지, 같은 날짜 덮어쓰기, 날짜 변경, 미래 +7일 작성 가능·±8일 불가(주소 정리), 7일 기록 목록 15카드(핵심 가치·Q1 미리보기, 점수 배지 없음, 오늘/예정 배지, 오늘 카드 스크롤), 상세(읽기 전용·수정·삭제 confirm), 잘못된 해시.
4. 다운로드 3종(txt/json/png): `URL.createObjectURL`·`HTMLAnchorElement.prototype.click`을 임시로 가로채 Blob 바이트·파일명(`value-in-action_*`)·호출 횟수·간격(약 300ms) 확인. txt BOM(EF BB BF)·json BOM 없음·`JSON.parse`·핵심 가치 포함·점수 문구 없음·리플렉션 미포함·범위(오늘-6일~오늘, 예정일 제외). PNG는 시그니처·폭 1080·높이 ≤12000·분할·`n/N`, 가로챈 Blob을 `Image`로 띄워 스크린샷으로 한글 깨짐·레이아웃(흰 배경·남색·파랑 톤) 확인.
5. 주간 리플렉션: 잠금 없이 접근, 저장·수정·삭제(confirm 취소 시 보존), oneThing 비어도 저장·4개 모두 비면 불가, 저장 후 기록 데이터(`valueInAction.v1`) 불변, 배너(기록 5일 미만 미노출 / 5일 이상+미저장 노출 — 화면 A 저장 직후 즉시, 화면 B 최상단 / 리플렉션 저장 후 사라짐 / 닫기는 세션 유지 / 기록 삭제로 5일 미만이 되면 제거), 이미지 버튼(미저장·입력만 하고 미저장이면 "먼저 저장해 주세요", 저장 후 생성·파일명 `value-in-action_reflection_2026-12-23.png`, 가로챈 Blob을 `Image`로 띄워 스크린샷으로 원문 문구·한글·밑줄 레이아웃 확인, 긴 답변 분할 `(이어짐)`·`n/N`, 진행 중 버튼 비활성·중복 클릭 방지).
6. **데이터 분리**: 같은 origin에서 `dailyObserve.v1` 샘플 데이터를 넣어도 value-in-action이 읽지 않고 쓰지도 않음(두 키 영역 상호 불변). 네트워크 요청 0건.
7. 예외: 빈 저장소, 손상 JSON(`valueInAction.v1`, `valueInAction.reflection.v1` 각각), `ReflectionBanner`·`ValueExportImage`·`ValueReflectionImage` 부재(임시 undefined 후 재렌더) 시 해당 기능만 숨김·화면 정상, 이미지 `render` reject·`save` false 시 `role=alert`+버튼 복구, 콘솔 오류 0.
8. 375px(`resize_window` 모바일 프리셋) 가로 스크롤 없음·탭 3개 줄바꿈·터치 44px·입력 16px 이상 — 화면 A·B·C·D 모두. 끝나면 `desktop` 프리셋으로 복구.
9. XSS: `<script>`, `&`, 따옴표를 핵심 가치·Q1~Q5·리플렉션에 입력해 화면·txt/json·PNG에서 텍스트로 표시되는지.
10. 테스트 후 `valueInAction.*`·sessionStorage 테스트 값, 가로챈 함수, 뷰포트 에뮬레이션 정리, 서버 중지(다른 Work 없음).
11. 실행 불가 항목(iOS Safari·Android 실기기, 실제 저장 대화상자, file://)은 "미검증"과 사유를 적는다. 추측으로 PASS 금지.

## review.md 형식 (개조식, 간결)
- 요약: 전체 판정(통과/수정 필요), 치명·주요·경미 버그 건수
- 체크리스트 결과 표(항목, 결과, 근거)
- 문구 원문 대조 결과
- 발견 이슈 목록(심각도, 파일:줄, 재현 절차, 권장 수정, 담당 Work A~H 표기)
- 미검증 항목과 사유

끝나면 요약(판정, 버그 건수, 미검증)을 짧게 보고.
