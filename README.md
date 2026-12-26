# OMO 오모시로이 블로그

“기술 블로그가 재미있으면 좋겠다”라는 생각에서 시작한 프로젝트입니다. 홈에서 분홍색 타일을 누르거나 타일 위로 마우스를 옮기면 게시판이 열립니다. 키보드로는 ‘게시판 열기’ 링크에서 Enter를 누르세요.

메뉴에서 원하는 화면을 고르거나 오른쪽 스위치를 껐다 켜서 다음 화면으로 넘어갈 수 있습니다.

| 주소 | 화면 |
| --- | --- |
| `/board` | 제목·본문·태그를 검색하고 글을 카드나 목록으로 봅니다. 검색어와 태그, 보기 방식, 페이지 번호가 주소에 남습니다. |
| `/omo-board-detail?index=5` | 글 하나를 바로 엽니다. ‘돌아가기’를 누르면 게시판으로 이동합니다. |
| `/guestbook` | 포스트잇을 추가하고 내용을 고치거나 위치를 옮깁니다. 화면을 떠나면 메모는 초기화됩니다. |
| `/game` | 캔을 선택하거나 드래그하고 애니메이션을 바꿉니다. |
| `/road-map` | 기술을 분류별로 살펴보고 이름을 눌러 설명을 읽습니다. |
| `/space` | 마우스 움직임에 반응하는 별과 별똥별을 봅니다. |

## Markdown으로 글 쓰기

앱 폴더(`omo/`)에서 다음 명령을 실행하세요. [글 폴더](omo/content/posts)에 `react-hooks.md` 초안이 생깁니다. 같은 이름의 파일이 있으면 덮어쓰지 않고 멈춥니다.

```sh
npm run post -- react-hooks
```

파일 맨 위에서 `---`로 구분한 영역에 제목과 태그 등을 YAML 형식으로 적으세요. 그 아래에 Markdown으로 본문을 쓰세요.

```markdown
---
title: "글 제목"
date: 2026-12-27
tags: ["React", "Hooks"]
draft: true
---

여기에 본문을 작성하세요.
```

- 파일 이름이 글 주소에 들어갑니다. 예를 들어 `react-hooks.md`의 주소는 `/omo-board-detail?index=react-hooks`입니다. 기존 링크를 유지하려면 제목만 고치고 파일 이름은 그대로 두세요.
- 발행할 때는 제목과 본문을 채우고 `draft: false`로 바꾼 뒤 빌드하고 배포하세요. `draft`를 생략해도 발행됩니다. `draft: true`인 글은 목록과 검색, 상세 화면에 나오지 않습니다. **공개 저장소에 올린 초안은 GitHub에서 누구나 읽을 수 있습니다.** 공개 전에는 로컬에만 보관하세요.
- `date`와 `author`, `tags`는 선택 사항입니다. 명령으로 만든 초안의 날짜는 한국 시간 기준입니다. 날짜가 있는 글은 최신순으로, 날짜가 없는 글은 그 뒤에 파일 이름순으로 나옵니다.
- 표와 목록, 링크, 코드 블록을 쓸 수 있습니다. HTML 태그는 실행하지 않고 글자로 보여 줍니다.

## 태그로 찾기

검색창에 `React`를 입력하면 제목과 본문, 태그를 함께 검색합니다. `#React`를 입력하면 해당 태그가 붙은 글만 나옵니다. 태그 버튼과 검색어를 함께 쓰면 결과를 더 좁힐 수 있습니다. 예를 들어 `/board?q=useState&tag=React`에서 React 태그가 붙은 글 중 useState를 다룬 글을 찾을 수 있습니다. ‘전체’를 누르면 선택한 태그만 해제됩니다.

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

앱 폴더에서 실행합니다. Playwright는 테스트에 필요한 서버를 로컬 포트 3291에 띄웁니다. 다른 포트를 쓰려면 `PLAYWRIGHT_PORT=3391 npm test`처럼 지정하세요. 처음 실행할 때는 Chromium을 설치하세요.

```sh
npx playwright install chromium
npm test
npm run lint
npm run build
```

이미 설치한 Google Chrome을 쓰려면 macOS에서 `PLAYWRIGHT_CHANNEL=chrome npm test`를 실행하세요.
