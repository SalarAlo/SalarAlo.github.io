import { access, readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readArticles, summarize } from './scripts/articles.mjs'
import { documentHtml } from './scripts/html.mjs'

const acceptsHtml = request => request.headers.accept?.includes('text/html')

function staticRoutes() {
  return {
    name: 'portfolio-routes',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (!acceptsHtml(request)) return next()
        const pathname = new URL(request.url, 'http://localhost').pathname
        if (pathname.startsWith('/@') || (pathname.includes('.') && !pathname.endsWith('.html'))) return next()

        try {
          const [{ articlePath, pageMarkup }, template, articles] = await Promise.all([
            server.ssrLoadModule('/src/entry-server.tsx'),
            readFile('index.html', 'utf8'),
            readArticles(),
          ])
          const route = pathname === '/index.html' || pathname.endsWith('/') ? pathname.replace('/index.html', '/') : `${pathname}/`
          const article = articles.find(item => articlePath(item.slug) === route)
          const summaries = articles.map(summarize)
          const page = pageMarkup(route, summaries, article)
          const templateWithStyles = route === '/' ? template : template.replace(
            '<script type="module" src="/src/main.tsx"></script>',
            '<link rel="stylesheet" href="/src/styles.css">',
          )
          const html = documentHtml(templateWithStyles, page, {
            summaries: route === '/' ? summaries : undefined,
            mathCss: article?.html.includes('class="katex') ? '/node_modules/katex/dist/katex.min.css' : undefined,
          })
          response.statusCode = page.isMissing ? 404 : 200
          response.setHeader('Content-Type', 'text/html; charset=utf-8')
          response.end(await server.transformIndexHtml(pathname, html))
        } catch (error) {
          server.ssrFixStacktrace(error)
          next(error)
        }
      })
    },
    configurePreviewServer(server) {
      const dist = resolve(server.config.root, server.config.build.outDir)
      return () => {
        server.middlewares.use(async (request, response, next) => {
          if (!acceptsHtml(request)) return next()
          // Vite rewrites directory routes to index.html before this middleware.
          const pathname = new URL(request.url, 'http://localhost').pathname
          const page = resolve(dist, `.${pathname}`)
          if (page.startsWith(dist + sep) && page.endsWith('.html')) {
            const exists = await access(page).then(() => true, () => false)
            if (exists) return next()
          }
          try {
            const html = await readFile(resolve(dist, '404.html'), 'utf8')
            response.statusCode = 404
            response.setHeader('Content-Type', 'text/html; charset=utf-8')
            response.end(html)
          } catch (error) {
            next(error)
          }
        })
      }
    },
  }
}

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), staticRoutes()],
  appType: 'mpa',
  build: {
    copyPublicDir: !isSsrBuild,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
}))
