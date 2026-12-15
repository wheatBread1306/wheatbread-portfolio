# wheatBread1306 Portfolio Website

Welcome to the source code of my personal portfolio website! 

🌐 **Live Demo:** [https://wheatbread.dev/](https://wheatbread.dev/)

## Overview
This is a responsive, dark-themed portfolio website built with [Astro](https://astro.build/), designed to showcase my projects, particularly audio plugins developed using the C++ JUCE framework. 

The site focuses on a minimalist aesthetic with smooth interactions, featuring a custom interactive wave animation in the background and a seamless language toggle between English and Japanese.

## Features
- **Dark Mode Design:** A sleek, modern user interface.
- **Interactive Canvas Animation:** A custom dynamic wave background implemented using HTML5 Canvas.
- **Bilingual Support:** Seamless toggling between English (Default) and Japanese using vanilla JavaScript.
- **Responsive Layout:** Optimized for both desktop and mobile viewing.
- **Static Output, Zero Runtime Dependencies:** Astro generates plain static HTML at build time. The only client-side JavaScript is a small vanilla script.

## Project Structure
- `src/pages/` - Pages. `index.astro` is the top page, `works/` holds the project pages, `blog/` renders the blog.
- `src/layouts/BaseLayout.astro` - Shared `<head>`, header, footer and script.
- `src/components/` - Header, footer, work card and post tags.
- `src/content/works/` - One JSON file per work. The top page's Works cards are generated from these.
- `src/content/blog/` - Blog posts. Add a folder with an `index.md` (and its images) to publish a post.
- `src/styles/` - `style.css` for the site and `blog.css` for the blog.
- `public/` - Files served as-is: `js/script.js` (language toggle, mobile menu, wave animation) and `assets/`.

## Development
- `npm install` - Install dependencies.
- `npm run dev` - Start the local dev server.
- `npm run build` - Output the static site to `dist/`.
- `npm run preview` - Serve `dist/` locally.

### Blog post frontmatter
```md
---
title: 日本語タイトル
title_en: English title
date: 2026-12-01
tags: JUCE, C++
description: 日本語の説明
description_en: English description
og_image: ./thumbnail.png
---
```

`og_image` is optional. When omitted, the first image in the post body is used for the OGP image and the blog list thumbnail.

Blog post math uses KaTeX. Write inline math as `$E = mc^2$` and display math between `$$` delimiters.

## Author
**wheatBread1306**
- Computer Science student at Future University Hakodate.
- Developer of unique, high-quality audio plugins.
- [GitHub](https://github.com/wheatBread1306) | [Gumroad](https://wheatbread.gumroad.com/)

---

*This site is built with `npm run build` and deployed to Cloudflare Workers (static assets from `dist/`).*
