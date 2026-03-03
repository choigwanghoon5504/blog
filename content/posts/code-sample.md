---
title: 코드 하이라이트 예시
date: 2025-03-02
tags: [개발, 마크다운]
categories: [개발]
---

# 코드 블록

마크다운에서 코드 블록을 쓰면 빌드 시 문법 하이라이트가 적용됩니다.

## JavaScript

```javascript
function greet(name) {
  return `Hello, ${name}!`;
}
console.log(greet('블로그'));
```

## JSON

```json
{
  "title": "정적 블로그",
  "features": ["마크다운", "태그", "카테고리", "월별 아카이브"]
}
```

인라인 코드는 `npm run build` 처럼 표시됩니다.
