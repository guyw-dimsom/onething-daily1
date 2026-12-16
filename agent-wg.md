# 지침 WG: 화면 D 「주간 리플렉션」 + 배너

먼저 `value-in-action/agent-common.md`, `spec.md`(2항 화면 D·배너, 3항 리플렉션 API, 5항 `reflection.js` 계약, 7항 리플렉션 체크리스트, 8항 13~22번)를 읽는다. WA는 완료되어 있다. 실제 `js/storage.js`(리플렉션 API·`REFLECTION_*` 상수)·`app.js`·`css/common.css`를 읽고 맞춘다. `ValueReflectionImage`(WH)는 **동시에 작성 중**이므로 계약만 믿고 작업한다.

## 수정 범위 (이 파일만 생성)
- `value-in-action/css/reflection.css`
- `value-in-action/js/reflection.js`
- 그 외 금지(daily-observe 읽기 전용). 다른 Work가 병렬 진행 중.

## 참고 (복제하지 말고 구조만 참고, 이 시트에 맞게 새로 작성)
`daily-observe/js/reflection.js`, `daily-observe/css/reflection.css` — **지난 기록 다시 읽기·대상 7일 스냅샷·진행률 단계는 이번 시트에 없으므로 만들지 않는다.**

## 구현 요구
- `window.Screens.reflection = { render(container, params) }`(IIFE). `periodKey = ValueStore.reflectionPeriodKey()`.
- 화면 구성(spec 2항 화면 D, **문구는 `REFLECTION_TEXT`·`REFLECTION_QUESTIONS` 상수만 참조**, 하드코딩 금지): ① `REFLECTION_TEXT.kicker`(소제목)·`title`(제목, 크고 굵게)·파란 구분선·`sessionLine` ② Q1~Q3(`Q1.` 번호 표기, 굵은 남색 질문 + 밑줄 스타일 여러 줄 textarea, label 연결, 16px 이상, 터치 44px) ③ `oneThingLabel` + textarea(비워도 저장 가능) ④ `submitNotice`(보조 회색 작은 본문, 대비 4.5:1 이상) ⑤ `appNotice` 1줄 ⑥ 버튼 「저장」「리플렉션 삭제」(저장본이 있을 때만, confirm) 「이미지(PNG)로 받기」.
- 잠금 없음: 기록 일수와 무관하게 항상 작성 가능. 저장본이 있으면 불러와 수정(덮어쓰기). 저장은 `ValueStore.saveReflection(periodKey, {r1,r2,r3,oneThing})`. 4개 모두 비면 저장하지 않고 안내(`role=alert`), 성공 `role=status` "저장되었습니다", 실패 `role=alert` "저장하지 못했습니다" + 입력값 유지.
- 이미지 버튼: `window.ValueReflectionImage`가 없거나 `isSupported()` false면 숨김. 클릭 시 **저장된 내용 기준**(`getReflection(periodKey)`)으로 생성: 저장본이 없거나 화면 입력이 저장본과 다르면(미저장 변경) "먼저 저장해 주세요" 안내하고 생성하지 않음. 흐름: `render(entry, new Date())` → `fileNames(periodKey, blobs.length)` → `save(blobs, names)`. 진행 중 버튼들 비활성 + `role=status` "이미지를 만드는 중…", 성공 "이미지 N장을 내려받았습니다 (파일명…)"(2장 이상이면 "여러 파일 다운로드를 허용해야 모두 저장됩니다." 병기), 실패(reject·false·예외) `role=alert` "이미지를 만들지 못했습니다. 다른 브라우저에서 다시 시도해 주세요." 후 버튼 복구, 중복 클릭 방지.
- 화면 D 본문 상단에 시트 소제목·제목을 따로 표시(공통 헤더는 유지, 열린 질문 19 권장안).
- `window.ReflectionBanner = { create() }`: `ValueStore.reflectionBannerStatus().show`가 true이고 sessionStorage 닫기 값(`valueInAction.reflectionBannerDismissed` = periodKey)이 없을 때만 HTMLElement 반환, 아니면 null. 문구 `bannerText`, 「리플렉션 하기」(`<a href="#/reflection">`)·「닫기」(sessionStorage 기록 후 자기 제거, 접근 예외 try/catch). 클래스 `.reflect-banner`는 reflection.css에 정의(today·history에 삽입되는 공용 스타일).
- 사용자 입력 출력은 `.value`/`textContent`/`ValueUI.el`만. reflection.css: `.reflect-*` 접두사, 확정 색상, 375px 가로 스크롤 없음.

## 완료 기준
코드 검토와 계약 대조, 읽기 전용 브라우저 확인(화면 D 렌더·문구 원문 일치·375px, 배너 함수는 조건 미충족 시 null). **localStorage·sessionStorage 쓰기 금지**(저장·삭제·배너 표시 동작은 코드 검토로 확인하고 Review가 실행 검증). 서버 중지 금지.
