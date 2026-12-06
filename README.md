# Salar Alo

Personal portfolio for [salaralo.com](https://salaralo.com). React, TypeScript, Vite, Three.js, and React Three Fiber.

Requires Node.js 22.12 or newer.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

The build prerenders the home page, résumé, published articles, and `404.html` into `dist/`. The interactive Fibonacci sphere is contained in the hero. Its WebGL canvas loads when the hero comes into view and pauses offscreen. Registered links morph it into filled 3D symbols, and a local spring handles dragging and release. Symbol vectors and link mappings live in `src/components/particle-symbols.ts`. The hero includes a static render for browsers without WebGL.

The About, Projects, Experience, Writing, and Contact sections contain passive 3D particle sculptures. Each featured project has its own model. A shared Canvas 2D loop projects visible sculptures and pauses them offscreen. Static projections support reduced motion and browsers without JavaScript. Models live in `src/components/sculpture-models.ts`.

## Content

Edit [src/content/site.ts](src/content/site.ts) to update the profile, projects, links, experience, and previously recorded audience figures. The Resume links use the site's printable, fact-based résumé by default. To use a supplied PDF, put it in `public/` and set `resumeUrl` to its root-relative URL. TunaOS has a repository URL in the adjacent checkout, but the public endpoint returns 404. Set its `repository` field once a public URL is available.

The Origo previews are grayscale WebP exports of `resources/showcase/second.png` and `first.png` in the [Origo repository](https://github.com/SalarAlo/origo). Credit: Salar Alo — Origo Engine. See the accompanying [notice](public/images/origo-NOTICE.txt) and [license](public/images/origo-LICENSE.txt).

## Writing

Add a `lowercase-hyphenated-slug.md` under `src/content/articles/` with YAML front matter containing `title`, `description`, and `date` in `YYYY-MM-DD` format. Optional fields are `repository` (a GitHub repository URL) and `draft: true` to exclude an article from both the page output and the index. Use level-two and level-three headings for the automatic table of contents. Markdown supports GitHub-style tables, fenced code blocks with language labels, inline math with `$…$`, display math with `$$`, and images or diagrams in `public/` referenced by root-relative URLs. Untrusted raw HTML is omitted.

## GitHub Pages

In the GitHub repository’s **Settings → Pages**, select **GitHub Actions** as the publishing source and keep the custom domain set to `salaralo.com`. GitHub Actions uses this repository setting for the domain. The build also carries `public/CNAME` as a record of the intended hostname. The workflow builds and deploys on pushes to `main` and can also be run manually.
