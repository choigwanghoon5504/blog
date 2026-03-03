/**
 * 정적 블로그 빌드 (2~5단계 반영)
 * - 마크다운 + frontmatter → HTML (코드 하이라이트)
 * - 월별·태그·카테고리 페이지 생성
 * - dist/ 출력 → GitHub Pages
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT, 'content', 'posts');
const DIST_DIR = path.join(ROOT, 'dist');

/** GitHub Pages 프로젝트 사이트용 (예: /blog). 로컬은 빈 문자열 */
const BASE = (process.env.BASE_PATH || '').replace(/\/$/, '');

const marked = new Marked(
  markedHighlight({
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      const language = hljs.getLanguage(lang) ? lang : 'plaintext';
      return hljs.highlight(code, { language }).value;
    },
  })
);
marked.setOptions({ gfm: true });

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function toArray(v) {
  if (v == null) return [];
  return Array.isArray(v) ? v : [v];
}

function loadPosts() {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  const files = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith('.md'));
  const posts = files.map((file) => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf-8');
    const { data, content } = matter(raw);
    const slug = path.basename(file, '.md');
    const date = data.date ? new Date(data.date) : new Date();
    return {
      slug,
      ...data,
      date,
      tags: toArray(data.tags || []),
      categories: toArray(data.categories || []),
      body: marked.parse(content),
    };
  });
  return posts.sort((a, b) => b.date - a.date);
}

function groupByMonth(posts) {
  const map = new Map();
  for (const p of posts) {
    const key = `${p.date.getFullYear()}-${String(p.date.getMonth() + 1).padStart(2, '0')}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(p);
  }
  return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
}

function allTagsAndCategories(posts) {
  const tags = new Set();
  const categories = new Set();
  for (const p of posts) {
    p.tags.forEach((t) => tags.add(t));
    p.categories.forEach((c) => categories.add(c));
  }
  return { tags: [...tags].sort(), categories: [...categories].sort() };
}

function layout(title, body, active = '') {
  const nav = `
    <a href="${BASE}/" class="site-logo" aria-label="홈으로">
      <img src="${BASE}/blogicon.png" alt="" class="site-logo-icon" />
      <span class="site-logo-text">블로그</span>
    </a>
    <nav class="nav">
      <a href="${BASE}/" class="${active === 'home' ? 'active' : ''}">홈</a>
      <a href="${BASE}/about.html" class="${active === 'about' ? 'active' : ''}">어바웃</a>
      <a href="${BASE}/blog/" class="${active === 'blog' ? 'active' : ''}">블로그</a>
    </nav>`;
  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} | 블로그</title>
  <link rel="icon" type="image/png" href="${BASE}/favicon.png" />
  <link rel="stylesheet" href="${BASE}/style.css" />
  <link rel="stylesheet" href="${BASE}/highlight.css" />
</head>
<body>
  <header class="site-header"><div class="site-header-inner">${nav}</div></header>
  <main class="main">${body}</main>
  <footer class="site-footer"><p>정적 블로그 · GitHub Pages</p></footer>
</body>
</html>`;
}

function escapeHtml(s) {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugify(str) {
  return encodeURIComponent(String(str));
}

/** URL 경로로 디코딩된 이름 → 정적 서버가 디코딩 후 파일을 찾을 수 있도록 파일명은 원문 사용 */
function tagCategoryFilename(str) {
  return String(str).replace(/[/\\?*:"<>|]/g, '').trim() || 'index';
}

function postCard(p) {
  const tagsHtml =
    p.tags.length > 0
      ? `<span class="post-meta-tags">${p.tags.map((t) => `<a href="${BASE}/blog/tag/${slugify(t)}.html">${escapeHtml(t)}</a>`).join(', ')}</span>`
      : '';
  const catsHtml =
    p.categories.length > 0
      ? `<span class="post-meta-cats">${p.categories.map((c) => `<a href="${BASE}/blog/category/${slugify(c)}.html">${escapeHtml(c)}</a>`).join(', ')}</span>`
      : '';
  return `
    <article class="card">
      <h2><a href="${BASE}/blog/${p.slug}.html">${escapeHtml(p.title || p.slug)}</a></h2>
      <p class="meta">${p.date.toISOString().slice(0, 10)}${tagsHtml ? ' · ' + tagsHtml : ''}${catsHtml ? ' · ' + catsHtml : ''}</p>
    </article>`;
}

function build() {
  ensureDir(DIST_DIR);
  const posts = loadPosts();
  const byMonth = groupByMonth(posts);
  const { tags, categories } = allTagsAndCategories(posts);

  // 홈 — 히어로 + 최신글 미리보기
  const latestCount = 5;
  const latestPosts = posts.slice(0, latestCount);
  const latestHtml =
    latestPosts.length > 0
      ? `
    <section class="latest-on-home">
      <h2 class="latest-on-home-title">최신글</h2>
      <ul class="latest-on-home-list">
        ${latestPosts
          .map(
            (p) =>
              `<li><a href="${BASE}/blog/${p.slug}.html">${escapeHtml(p.title || p.slug)}</a><time>${p.date.toISOString().slice(0, 10)}</time></li>`
          )
          .join('\n')}
      </ul>
    </section>`
      : '';
  const homeHtml = `
    <section class="hero">
      <h1>환영합니다</h1>
      <p class="lead">마크다운으로 쓰는 정적 블로그입니다.</p>
      <p><a href="${BASE}/blog/" class="btn">블로그 보기</a></p>
    </section>
    ${latestHtml}`;
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), layout('홈', homeHtml, 'home'));

  // 어바웃
  const aboutPath = path.join(ROOT, 'content', 'about.md');
  let aboutBody = '<h1>어바웃</h1><p>이 블로그에 대한 소개입니다.</p>';
  if (fs.existsSync(aboutPath)) {
    const { content } = matter(fs.readFileSync(aboutPath, 'utf-8'));
    aboutBody = `<div class="post-body">${marked.parse(content)}</div>`;
  }
  fs.writeFileSync(path.join(DIST_DIR, 'about.html'), layout('어바웃', aboutBody, 'about'));

  ensureDir(path.join(DIST_DIR, 'blog'));

  // 블로그 목록 (인덱스) — 카드 + 태그/카테고리 필터
  let filterHtml = '';
  if (tags.length || categories.length) {
    filterHtml = '<div class="filters"><p class="filter-label">태그</p><ul class="tag-list">';
    tags.forEach((t) => {
      filterHtml += `<li><a href="${BASE}/blog/tag/${slugify(t)}.html">${escapeHtml(t)}</a></li>`;
    });
    filterHtml += '</ul><p class="filter-label">카테고리</p><ul class="tag-list">';
    categories.forEach((c) => {
      filterHtml += `<li><a href="${BASE}/blog/category/${slugify(c)}.html">${escapeHtml(c)}</a></li>`;
    });
    filterHtml += '</ul></div>';
  }
  const monthLinks = byMonth
    .map(
      ([key]) =>
        `<a href="${BASE}/blog/${key.replace('-', '/')}/">${key}</a>`
    )
    .join(' · ');
  const blogIndexHtml = `
    <h1>블로그</h1>
    ${monthLinks ? `<p class="month-nav">월별: ${monthLinks}</p>` : ''}
    ${filterHtml}
    <div class="post-list">${posts.map(postCard).join('\n')}</div>`;
  fs.writeFileSync(
    path.join(DIST_DIR, 'blog', 'index.html'),
    layout('블로그', blogIndexHtml, 'blog')
  );

  // 월별 페이지
  for (const [key, monthPosts] of byMonth) {
    const [y, m] = key.split('-');
    const dir = path.join(DIST_DIR, 'blog', y, m);
    ensureDir(dir);
    const monthTitle = `${y}년 ${parseInt(m, 10)}월`;
    const body = `<h1>${monthTitle}</h1><div class="post-list">${monthPosts.map(postCard).join('\n')}</div>`;
    fs.writeFileSync(path.join(dir, 'index.html'), layout(monthTitle, body, 'blog'));
  }

  // 태그별 페이지 (파일명은 원문 사용 → 서버가 URL 디코딩 후 해당 파일로 매칭)
  ensureDir(path.join(DIST_DIR, 'blog', 'tag'));
  for (const tag of tags) {
    const list = posts.filter((p) => p.tags.includes(tag));
    const body = `<h1>태그: ${escapeHtml(tag)}</h1><div class="post-list">${list.map(postCard).join('\n')}</div>`;
    fs.writeFileSync(
      path.join(DIST_DIR, 'blog', 'tag', `${tagCategoryFilename(tag)}.html`),
      layout(`태그: ${tag}`, body, 'blog')
    );
  }

  // 카테고리별 페이지
  ensureDir(path.join(DIST_DIR, 'blog', 'category'));
  for (const cat of categories) {
    const list = posts.filter((p) => p.categories.includes(cat));
    const body = `<h1>카테고리: ${escapeHtml(cat)}</h1><div class="post-list">${list.map(postCard).join('\n')}</div>`;
    fs.writeFileSync(
      path.join(DIST_DIR, 'blog', 'category', `${tagCategoryFilename(cat)}.html`),
      layout(`카테고리: ${cat}`, body, 'blog')
    );
  }

  // 각 포스트 페이지
  for (const post of posts) {
    const tagLinks =
      post.tags.length > 0
        ? post.tags.map((t) => `<a href="${BASE}/blog/tag/${slugify(t)}.html">${escapeHtml(t)}</a>`).join(', ')
        : '';
    const catLinks =
      post.categories.length > 0
        ? post.categories.map((c) => `<a href="${BASE}/blog/category/${slugify(c)}.html">${escapeHtml(c)}</a>`).join(', ')
        : '';
    const postBody = `
      <article class="post">
        <h1>${escapeHtml(post.title || post.slug)}</h1>
        <p class="meta">${post.date.toISOString().slice(0, 10)}${tagLinks ? ' · 태그: ' + tagLinks : ''}${catLinks ? ' · 카테고리: ' + catLinks : ''}</p>
        <div class="post-body">${post.body}</div>
      </article>`;
    fs.writeFileSync(
      path.join(DIST_DIR, 'blog', `${post.slug}.html`),
      layout(post.title || post.slug, postBody, 'blog')
    );
  }

  // 정적 자산 복사 (CSS, highlight 테마)
  const publicDir = path.join(ROOT, 'public');
  if (fs.existsSync(publicDir)) {
    const copy = (src, dest) => {
      const stat = fs.statSync(src);
      if (stat.isDirectory()) {
        ensureDir(dest);
        fs.readdirSync(src).forEach((f) => copy(path.join(src, f), path.join(dest, f)));
      } else fs.copyFileSync(src, dest);
    };
    copy(publicDir, DIST_DIR);
  }

  // highlight.js 테마 (빌드 시 복사, 없으면 최소 스타일)
  const hljsCss = path.join(ROOT, 'node_modules', 'highlight.js', 'styles', 'github.min.css');
  const outHljs = path.join(DIST_DIR, 'highlight.css');
  if (fs.existsSync(hljsCss)) {
    fs.copyFileSync(hljsCss, outHljs);
  } else {
    fs.writeFileSync(outHljs, '.hljs{background:#f6f8fa;padding:1em;border-radius:6px;overflow:auto;}\n');
  }

  console.log('빌드 완료:', DIST_DIR);
  console.log('포스트:', posts.length, '| 월별:', byMonth.length, '| 태그:', tags.length, '| 카테고리:', categories.length);
}

build();
