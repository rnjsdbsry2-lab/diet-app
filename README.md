# Dietmate v4 — 서버 전용 나이스 인증키

기존 GPT API 없는 식단·재고·식비·레시피 앱 유지. 공개 앱에 개인 데이터와 나이스 인증키를 포함하지 않습니다. Cloudflare Workers Free + KV 배포 준비 패키지입니다. 현재 실제 호스팅 배포 전입니다.

## 최초 1회 설정
1. Node.js 22 이상 설치, Cloudflare 계정 가입/로그인. Workers 무료 플랜 선택. `wrangler.jsonc`의 Worker 이름이 기존 작업과 겹치지 않는지 확인하세요.
2. 압축을 풀고 프로젝트 폴더에서 `npm install`, `npx wrangler login`, `npm run deploy` 실행. KV 자동 생성 및 설정 갱신 확인. 자동 생성이 지원되지 않으면 `npx wrangler kv namespace create NEIS_CACHE --binding NEIS_CACHE --update-config` 후 다시 배포.
3. `npm run secret` 실행 후 인증키를 숨김 입력에 붙여 넣습니다. HTML, Git, 설정 파일, 캡처에 키를 저장하지 않습니다. 이미 채팅 등에 공유한 키는 가능하면 재발급하고 새 키를 사용하세요.
4. 배포 출력에 표시된 HTTPS 주소에서 급식 메뉴 확인. 첫 예약 수집 전에는 수집 대기 상태가 정상입니다. Cloudflare 대시보드에서 예약 트리거와 실행 결과 확인. `/api/menus?region=S10`은 저장된 경남 자료만 제공하며, 최초 수집 전 503을 반환할 수 있습니다.
5. iOS Safari 공유 → 홈 화면에 추가. Android/PC Chrome 또는 Edge 메뉴 → 설치. 개인판 기존 기록은 개인 기기에서 JSON 백업 → 새 앱 설정 → JSON 가져오기로 이동. 공개 서버에 개인 백업을 올리지 않습니다.

## 동작
- UTC 00:15~16:15 매시간 한 지역, 전국 17개 지역 각각 하루 한 번 수집. 한국시간 09:15부터 다음 날 01:15까지 순차 갱신. 앱이 닫혀 있어도 서버에서 실행.
- 최근 7일 중 30개 급식 행을 페이지 순환 방식으로 표본 수집(전국 학교 전수 수집 아님). 각 지역 최대 65행, 최근 21일 보존을 목표로 하며 오류 시 이전 자료 유지. 앱은 최대 1,000행을 로컬 저장. 신규 메뉴명은 조리법 등록 전까지 후보로만 관리.
- 서버에서만 `NEIS_API_KEY` 사용. 공개 GET API는 지역 코드만 허용. 임의 URL·키·프록시 요청·공개 강제 수집·POST 불허. 사용자 조회는 KV에 저장된 자료만 읽음. 원본 오류 및 인증키가 포함된 URL 비공개.
- API 실패, 미수집, 신규 자료 없음, 마지막 성공 시각 구분. 무료 한도 초과 시 서비스가 제한될 수 있음. 실제 API 사용량 및 Worker CPU 한도는 배포 후 검증 필요.
- 식단 396종, 반찬 116종, 재고 차감, 비용 계산, 견적 기반 무료배송 조합 등 유지. 쇼핑몰 실시간 연동, 자동 장바구니 조작, 실시간 Google Sheets 동기화 미구현. 실제 시식/영양값 검증은 별도.

## 검증 및 한계
`npm test`: 서버 5개 및 공개 회귀 7개 통과. `python server/test-ui.py`: Python Playwright 및 Chromium으로 모의 응답 UI 테스트 통과. 실제 나이스 요청은 외부 네트워크 접근 제한으로 미검증. Cloudflare 실제 배포·예약 트리거·아이폰 설치도 미검증. 로컬 HTTP 및 서비스워커 런타임 테스트는 루프백 접근 제한으로 미완료.

## 구조
- `public/`: 공개 PWA 정적 파일 전용. 비공개 설정을 넣지 마세요.
- `server/worker.mjs`, `server/neis-parser.mjs`: 서버 예약 수집 및 읽기 전용 API.
- `source/`: 공개 앱 소스 및 메뉴 데이터. `python source/build_app.py`로 공개 index.html 재생성.
- `wrangler.jsonc`: Worker, 정적 파일, KV, cron 설정.
