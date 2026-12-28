# VJ Story

[Visit my portfolio](https://vjstory77.vercel.app/) · [Open the diary](https://vjstory77.vercel.app/readmode/) · [Credits & contributions](https://vjstory77.vercel.app/credits/)

I’m Peddenti Vijay Teja, a computer science student at Amity University Bengaluru. I built SocialBook as a place to share what I’m learning and the projects I’ve worked on, from a cricket review tool to a mock wallet with a quantum search demo.

## Explore the site

- **My Journey** shows two highlights per section. Expand an entry to see the projects, education and experiences behind it.
- **SocialBook** is a 3D diary. Scroll to the book and select **Open diary**, or open a chapter directly at a URL such as [/readmode/portfolio/](https://vjstory77.vercel.app/readmode/portfolio/).
- **Credits & Contributions** lists the original book, my work, design references and development tools. The credits roll can be paused or read at your own pace.

## Design and attribution

I designed the portfolio layout, selected and arranged the imagery and typefaces, created the personal chapter artwork, and adapted the reader for my story. I also worked on chapter navigation, the expandable timeline and loading performance.

The 3D book, page-turn animation and original navigation come from [The Book of Qbject](https://github.com/Qbject/the-book-of-qbject), © 2025 Qbject. The original [MIT license](LICENSE) is included. Some book textures and media still load from the original external asset host. Third-party artwork, fonts and media retain their respective rights.

[Gazi Jarin’s portfolio](https://www.gazijarin.com/) inspired the colours and typography of My Journey.

## Run locally

Use Node.js 22 and npm. From the repository root, run

~~~sh
npm ci
npm run dev
~~~

Open the local URL Vite prints. The reader requires WebGL and an internet connection for external media.

## Test and build

~~~sh
npm test
npm run build
npm run preview
~~~

Vite builds the portfolio and credits page into `dist/`. The build also emits static entry points for direct reader and chapter URLs. Vercel serves the generated assets with the cache settings in `vercel.json`.

## Where things live

| Area | Files |
| --- | --- |
| Landing page, timeline and footer | `index.html`, `src/socialbook.ts`, `src/diary-footer.css` |
| Reader loading and page artwork | `src/boot.ts`, `src/main.ts`, `src/diary-art/` |
| Three.js book and page rendering | `src/flipbook.ts`, `src/page.ts` |
| Chapter URLs | `src/chapter-routes.ts` |
| Credits, styling and playback | `credits/index.html`, `credits/credits.css`, `credits/credits.ts` |
