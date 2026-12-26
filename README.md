# OMO 오모시로이 블로그

홈을 열면 창밖의 야경과 고양이가 있는 심야 작업실이 나옵니다. 폴더를 열어 글을 고르거나 상단 돋보기를 눌러 검색하세요. 글을 읽고 ‘목록’을 누르면 열어 둔 폴더나 검색 결과로 돌아갑니다.

[모바일 첫 화면](docs/previews/night-mobile.png) · [데스크톱 첫 화면](docs/previews/night-desktop.png) · [글 읽기](docs/previews/night-reader.png) · [검색](docs/previews/search.png) · [저장한 글](docs/previews/saved.png)

[방명록](docs/previews/guestbook.png) · [캔 놀이터](docs/previews/game.png) · [로드맵](docs/previews/road-map.png) · [별빛 정원](docs/previews/space.png) · [메뉴](docs/previews/menu.png)

![픽셀 야경과 주제별 폴더가 나란히 놓인 심야 작업실](docs/previews/night-desktop.png)

넓은 화면에서는 상단에 다섯 메뉴가 보입니다. 모바일에서는 오른쪽 위 메뉴를 열어 이동하세요. 달이나 해를 눌러 테마를 바꾸면 다음에 같은 브라우저로 방문해도 설정이 유지됩니다.

글에서 ‘저장’을 누르면 상단 책갈피 메뉴에 모입니다. 책갈피는 같은 사이트와 브라우저에서만 볼 수 있습니다. 다른 기기와 동기화되지 않으며 사이트 데이터를 지우면 사라집니다.

| 주소 | 화면 |
| --- | --- |
| `/`, `/board` | 주제별 폴더를 열어 작업 노트를 읽습니다. |
| `/board?search=1` | 제목·본문·태그를 검색합니다. 검색어와 태그, 보기 방식, 페이지 번호가 주소에 남습니다. |
| `/board?saved=1` | 이 브라우저에 저장한 글을 봅니다. |
| `/omo-board-detail?index=5` | 글을 바로 열고 책갈피에 추가하거나 다음 글로 넘어갑니다. |
| `/intro` | 그림을 누르거나 마우스를 올리면 작업실이 열립니다. |
| `/guestbook` | 메모를 눌러 수정하고 오른쪽 위 손잡이를 끌어 순서를 바꿉니다. 화면을 떠나면 메모는 초기화됩니다. |
| `/game` | 캔을 끌어 쌓거나 두 번 눌러 움직임을 바꿉니다. 여러 개를 골라 함께 지울 수도 있습니다. |
| `/road-map` | 분야, 숙련도, 학습 기간에 따라 기술을 정리해 봅니다. 기술 이름을 누르면 설명이 열립니다. |
| `/space` | 밤하늘을 누르면 별똥별이 지나갑니다. 기기에서 동작 줄이기를 켜면 별이 그 자리에 남습니다. |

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

첫 번째 태그가 폴더 이름이 됩니다. 예를 들어 `tags: ["React", "Hooks"]`인 글은 React 폴더에 들어가고 두 태그 모두 검색할 수 있습니다. 태그가 없으면 기타 폴더에 들어갑니다.

검색창에 `React`를 입력하면 제목과 본문, 태그를 함께 검색합니다. `#React`를 입력하면 해당 태그가 붙은 글만 나옵니다. 태그 버튼과 검색어를 함께 쓰면 결과를 더 좁힐 수 있습니다. 예를 들어 `/board?q=useState&tag=React`에서 React 태그가 붙은 글 중 useState를 다룬 글을 찾을 수 있습니다. ‘전체’를 누르면 선택한 태그만 해제됩니다. 검색창의 지우기 버튼을 누르면 태그는 남고 검색어만 지워집니다.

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
