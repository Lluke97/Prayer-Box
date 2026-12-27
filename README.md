# Prayer Box (주섬주섬 청년부 중보기도)

주섬주섬 청년부 중보기도 신청 + 예배중 프로젝션용 디스플레이 사이트 프로토타입.

- 주간(월~일) 단위로 기도제목을 모읍니다.
- 제출 화면 / 디스플레이(슬라이드쇼) 화면 두 가지 뷰 제공 (`#submit`, `#display`)
- 디스플레이 화면에서 해당 주 기도제목을 PPT(.pptx) / PDF / JPG(zip)로 내보내기 가능 (PDF·JPG는 한 페이지에 5명)
- 현재는 브라우저 localStorage 기반 프로토타입입니다 (기기 간 실시간 동기화는 아직 지원하지 않음).

## 배포 구조 (GitHub + Railway)

- `server.js` : Express 서버. `/api/prayers`로 기도제목을 저장/조회/삭제.
- `public/index.html` : 제출 화면(`#submit`) + 디스플레이 화면(`#display`), 서버 API를 폴링(4초)해서 여러 기기 간 동기화.
- 데이터는 `DATA_DIR` 환경변수 경로(JSON 파일)에 저장됩니다. Railway에서는 볼륨을 마운트하고 `DATA_DIR`을 그 경로로 지정해야 재배포 후에도 데이터가 유지됩니다.
