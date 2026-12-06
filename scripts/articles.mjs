import { readdir, readFile } from 'node:fs/promises'
import GithubSlugger from 'github-slugger'
import { toString } from 'mdast-util-to-string'
import rehypeHighlight from 'rehype-highlight'
import rehypeKatex from 'rehype-katex'
import rehypeStringify from 'rehype-stringify'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import { parse } from 'yaml'

const directory = new URL('../src/content/articles/', import.meta.url)

export const summarize = ({ slug, title, description, date, minutes }) => ({ slug, title, description, date, minutes })

async function readArticle(filename) {
  const slug = filename.slice(0, -3)
  const source = await readFile(new URL(filename, directory), 'utf8')
  const processor = unified().use(remarkParse).use(remarkFrontmatter).use(remarkGfm).use(remarkMath)
  const tree = processor.parse(source)
  const frontmatter = tree.children.find(node => node.type === 'yaml')
  const data = frontmatter ? parse(frontmatter.value) : null

  if (data?.draft === true) return null
  const date = data?.date
  const parsedDate = typeof date === 'string' ? new Date(date) : null
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !parsedDate || Number.isNaN(+parsedDate) ||
    parsedDate.toISOString().slice(0, 10) !== date || typeof data?.title !== 'string' || !data.title.trim() ||
    typeof data?.description !== 'string' || !data.description.trim()) {
    throw new Error(`${filename} needs a lowercase slug, title, description, and valid YYYY-MM-DD date.`)
  }
  if (data.repository && (typeof data.repository !== 'string' || !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(data.repository))) {
    throw new Error(`${filename} needs a valid https://github.com repository URL.`)
  }

  const slugger = new GithubSlugger()
  const toc = []
  visit(tree, 'heading', node => {
    node.depth = Math.max(2, node.depth)
    const text = toString(node)
    const id = slugger.slug(text)
    node.data = { hProperties: { id } }
    if (node.depth <= 4) toc.push({ id, text, level: node.depth })
  })
  const words = tree.children.filter(node => node.type !== 'yaml').map(node => toString(node)).join(' ').match(/\S+/g)?.length ?? 0

  const renderer = processor()
    .use(remarkRehype)
    .use(rehypeKatex)
    .use(rehypeHighlight)
    .use(() => html => visit(html, { type: 'element', tagName: 'img' }, node => {
      Object.assign(node.properties, { loading: 'lazy', decoding: 'async' })
    }))
    .use(rehypeStringify)
  const html = renderer.stringify(await renderer.run(tree))
  return { slug, title: data.title, description: data.description, date, minutes: Math.max(1, Math.ceil(words / 220)), repository: data.repository, toc, html }
}

export async function readArticles() {
  const files = (await readdir(directory)).filter(filename => /^[^/]+\.md$/.test(filename))
  const articles = await Promise.all(files.map(readArticle))
  return articles.filter(Boolean).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}
