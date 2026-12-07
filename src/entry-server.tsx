import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import App from './App'
import { ArticlePage, NotFound, Resume } from './components/StaticPages'
import { articlePath, type Article, type ArticleSummary } from './content/articles'
import { fullName, profile } from './content/site'

export { articlePath }
export { youtubeHandle } from './content/site'
export const origin = profile.url

const defaultDescription = `${fullName} is a software developer working with C++, systems programming, computer graphics and artificial intelligence.`

export function pageMarkup(pathname: string, articles: ArticleSummary[], article?: Article, youtubeSubscribers?: number) {
  const isHome = pathname === '/'
  const isResume = pathname === '/resume/'
  const isMissing = !isHome && !isResume && !article
  const title = isHome ? `${fullName} — Software Developer` : `${article?.title ?? (isResume ? 'Resume' : 'Page not found')} · ${fullName}`
  const description = article?.description ?? (isResume ? `Experience, education and projects of ${fullName}.` : defaultDescription)
  const canonical = `${origin}${pathname}`
  const head = renderToStaticMarkup(
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {isMissing ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={canonical} />}
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:site_name" content={fullName} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      {!isMissing && <meta property="og:url" content={canonical} />}
      <meta property="og:image" content={`${origin}/images/social.jpg`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Salar Alo, software developer" />
      <meta name="twitter:card" content="summary_large_image" />
      {article && <meta property="article:published_time" content={article.date} />}
    </>,
  )
  const body = isHome ? renderToString(<App articles={articles} youtubeSubscribers={youtubeSubscribers} />) : renderToStaticMarkup(
    article ? <ArticlePage article={article} /> : isResume ? <Resume /> : <NotFound />,
  )
  return { head, body, isMissing }
}
