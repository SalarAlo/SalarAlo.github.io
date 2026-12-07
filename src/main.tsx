import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import type { ArticleSummary } from './content/articles'
import './styles.css'

const root = document.getElementById('root')!
const articles: ArticleSummary[] = JSON.parse(document.getElementById('article-index')?.textContent ?? '[]')
const subscriberCount: unknown = JSON.parse(document.getElementById('youtube-subscriber-count')?.textContent ?? 'null')
const youtubeSubscribers = typeof subscriberCount === 'number' && Number.isSafeInteger(subscriberCount) && subscriberCount >= 0
  ? subscriberCount : undefined
const app = <App articles={articles} youtubeSubscribers={youtubeSubscribers} />

if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
