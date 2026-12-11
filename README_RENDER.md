# Dietmate v4 — Render 정적 배포판

공개용 소스만 들어 있습니다. 개인 기록 및 인증키를 이 저장소에 올리지 마세요.

1. 이 폴더 내용 전체를 별도 GitHub 저장소의 기본 브랜치에 업로드합니다.
2. Render Static Site: 해당 저장소, publish path `public`, build command `echo Static app ready`, 환경변수 `SKIP_INSTALL_DEPS=true`, 자동 배포 활성화. 정적 사이트를 먼저 설치 가능한 HTTPS 주소로 배포합니다.
3. GitHub 저장소 Settings → Secrets and variables → Actions에 `NEIS_API_KEY` 저장(가능하면 기존 공유 키를 재발급). 값은 저장소 파일·Render 정적 빌드·공개 HTML에 넣지 않습니다.
4. Actions의 Refresh public NEIS snapshots를 최초 수동 실행하고, 생성된 공개 JSON에 비밀이 없는지 확인합니다. Render가 해당 커밋을 자동 배포하는지 확인합니다. 이후 한국시간 09:23 일일 예약 실행(지연 가능). 현재 서버/실제 인증키 연동은 미검증입니다. 실패하면 이전 데이터 보존, 앱에 마지막 성공 시각 표시. 17개 지역 표본이며 전국 전수는 아닙니다.
5. iPhone Safari에서 실제 HTTPS 앱 주소 → 공유 → 홈 화면에 추가. 개인 기록은 별도 비공개 JSON 백업을 앱 설정에서 가져옵니다.

GitHub Actions는 계정 한도와 저장소 정책, Render는 대역폭/빌드 한도를 따릅니다. 공개 저장소의 예약 작업은 장기간 활동이 없으면 중단될 수 있습니다. 무료 한도와 실제 예약/배포 동작은 운영 시 확인하세요. Cloudflare용 기존 worker 파일은 참고용으로 유지하되 이 배포판의 앱은 정적 JSON만 읽습니다.

`npm test`로 기존 엔진 및 서버/정적 갱신 모의 테스트를 실행합니다. 실제 최저가 자동 수집, 장바구니 연동, Sheets 실시간 동기화는 아직 구현되지 않았습니다.
