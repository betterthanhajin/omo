# OMO 오모시로이 블로그

“기술 블로그가 재미있으면 좋겠다”라는 생각에서 시작한 프로젝트입니다. 홈에서 분홍색 타일을 누르거나 타일 위로 마우스를 옮기면 게시판이 열립니다. 키보드로는 ‘게시판 열기’ 링크에서 Enter를 누르세요.

메뉴에서 원하는 화면을 고르거나 오른쪽 스위치를 껐다 켜서 다음 화면으로 넘어갈 수 있습니다.

| 주소 | 화면 |
| --- | --- |
| `/board` | 제목과 본문을 검색하고 글을 카드나 목록으로 봅니다. 검색어와 보기 방식, 페이지 번호가 주소에 남습니다. |
| `/omo-board-detail?index=5` | 글 하나를 바로 엽니다. ‘돌아가기’를 누르면 게시판으로 이동합니다. |
| `/guestbook` | 포스트잇을 추가하고 내용을 고치거나 위치를 옮깁니다. 화면을 떠나면 메모는 초기화됩니다. |
| `/game` | 캔을 선택하거나 드래그하고 애니메이션을 바꿉니다. |
| `/road-map` | 기술을 분류별로 살펴보고 이름을 눌러 설명을 읽습니다. |
| `/space` | 마우스 움직임에 반응하는 별과 별똥별을 봅니다. |

게시글은 [로컬 예시 데이터](omo/lib/posts.ts)를 사용합니다. 작성자와 날짜, 조회 수, 댓글 수는 화면을 시연하기 위한 값입니다.

## 로컬 실행

Node.js 22와 npm으로 확인했습니다. 저장소 안의 `omo/` 폴더에 Next.js 앱이 있습니다.

```sh
git clone https://github.com/betterthanhajin/omo.git
cd omo/omo
npm ci
npm run dev
```

브라우저에서 [localhost:3000](http://localhost:3000)을 여세요.

## 테스트와 빌드

앱 폴더에서 실행합니다. Playwright는 테스트에 필요한 서버를 로컬 포트 3291에 띄웁니다. 처음 실행할 때는 Chromium을 설치하세요.

```sh
npx playwright install chromium
npm test
npm run lint
npm run build
```

이미 설치한 Google Chrome을 쓰려면 macOS에서 `PLAYWRIGHT_CHANNEL=chrome npm test`를 실행하세요.
