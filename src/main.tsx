import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import type { ArticleSummary } from './content/articles'
import './styles.css'

const root = document.getElementById('root')!
const articles: ArticleSummary[] = JSON.parse(document.getElementById('article-index')?.textContent ?? '[]')
const app = <App articles={articles} />

if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
