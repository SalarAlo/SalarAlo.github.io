import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { articlePath, origin, pageMarkup } from '../.ssr/entry-server.js'
import { readArticles, summarize } from './articles.mjs'
import { documentHtml } from './html.mjs'

const template = await readFile('dist/index.html', 'utf8')
const staticTemplate = template.replace(/<script\b[^>]*type="module"[^>]*>\s*<\/script>/g, '')
const articles = await readArticles()
const summaries = articles.map(summarize)
const routes = ['/', '/resume/', ...articles.map(article => articlePath(article.slug))]
const outputPaths = [...routes, '/404.html']
const hasMath = article => article?.html.includes('class="katex')

if (articles.some(hasMath)) {
  await mkdir('dist/assets/math', { recursive: true })
  await cp('node_modules/katex/dist/katex.min.css', 'dist/assets/math/katex.min.css')
  await cp('node_modules/katex/dist/fonts', 'dist/assets/math/fonts', { recursive: true })
}

for (const path of outputPaths) {
  const article = articles.find(item => articlePath(item.slug) === path)
  const home = path === '/'
  const output = resolve('dist', `.${path}${path.endsWith('/') ? 'index.html' : ''}`)
  await mkdir(dirname(output), { recursive: true })
  await writeFile(output, documentHtml(home ? template : staticTemplate, pageMarkup(path, summaries, article), {
    summaries: home ? summaries : undefined,
    mathCss: hasMath(article) ? '/assets/math/katex.min.css' : undefined,
  }))
}

const urls = routes.map(path => `  <url><loc>${origin}${path}</loc></url>`).join('\n')
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`)
