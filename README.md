# 정적 블로그 (GitHub Pages)

마크다운으로 글을 쓰고, 빌드한 정적 파일을 GitHub Pages에 호스팅하는 블로그입니다.

## 구성 (2~5단계 반영)

- **빌드**: `npm run build` → `dist/` 에 HTML 생성
- **콘텐츠**: `content/posts/*.md` (frontmatter: title, date, tags, categories)
- **메뉴**: 홈, 어바웃, 블로그
- **마크다운**: 코드 블록 문법 하이라이트(highlight.js)
- **월별**: `/blog/2025/03/` 형태로 월별 아카이브 페이지 자동 생성
- **태그/카테고리**: `/blog/tag/태그명.html`, `/blog/category/카테고리명.html` 자동 생성, 블로그 목록에서 필터 링크 제공
- **디자인**: Noto Serif KR + JetBrains Mono, 카드형 목록, 가독성 중심 스타일
- **배포**: `.github/workflows/deploy.yml` → Push 시 GitHub Pages 배포

## 사용법

```bash
npm install
npm run build
npm run preview   # dist/ 로컬 미리보기 (serve)
```

## 폴더 구조

```
Blog/
├── content/
│   ├── about.md       # 어바웃 페이지 원본
│   └── posts/         # 블로그 글 (.md)
├── public/
│   └── style.css      # 공통 스타일 (빌드 시 dist로 복사)
├── scripts/
│   └── build.js       # 정적 빌드 스크립트
├── dist/              # 빌드 결과 (배포용)
└── .github/workflows/deploy.yml
```

## GitHub Pages 설정

1. 저장소 **Settings → Pages**
2. **Source**: GitHub Actions 선택
3. `main` 브랜치에 Push 하면 자동 빌드·배포됩니다.

글은 `content/posts/`에 마크다운으로 추가한 뒤 `npm run build`로 다시 빌드하면 됩니다.
