import type { ReactNode } from 'react'
import { AchievementsList, ExperienceList } from '../App'
import { formatDate, type Article } from '../content/articles'
import { emailHref, fullName, profile, projects, resumeSkills } from '../content/site'
import { Footer, Header } from './Layout'

function StaticPage({ children }: { children: ReactNode }) {
  return <><Header /><main id="main" className="frame static-page" tabIndex={-1}>{children}</main><Footer /></>
}

export function Resume() {
  return (
    <StaticPage>
      <p className="small-note">Resume</p>
      <h1>{fullName}</h1>
      <p className="body-copy">{profile.location}{emailHref && <> · <a className="text-link" href={emailHref}>{profile.businessEmail}</a></>}</p>
      <section className="resume-section"><h2>Experience & education</h2><ExperienceList detailed /></section>
      <section className="resume-section"><h2>Selected projects</h2>
        <ul className="achievement-list">{projects.map(project => (
          <li key={project.name}>
            <h3>{project.repository ? <a className="text-link" href={project.repository}>{project.name}</a> : project.name}</h3>
            <p>{project.description}</p>
          </li>
        ))}</ul>
      </section>
      <section className="resume-section"><h2>Achievements</h2><AchievementsList /></section>
      <section className="resume-section">
        <h2>Technical skills</h2>
        <dl className="resume-skills">
          {resumeSkills.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
    </StaticPage>
  )
}

export function NotFound() {
  return (
    <StaticPage>
      <p className="small-note">404</p>
      <h1>Page not found</h1>
      <p className="body-copy">The page you’re looking for couldn’t be found.</p>
      <a className="button button-primary" href="/">Back to portfolio</a>
    </StaticPage>
  )
}

export function ArticlePage({ article }: { article: Article }) {
  return (
    <StaticPage>
      <a className="text-link small-note" href="/#writing">All writing</a>
      <article>
        <header className="article-header">
          <h1>{article.title}</h1>
          <p className="body-copy">{article.description}</p>
          <p className="small-note"><time dateTime={article.date}>{formatDate(article.date)}</time> · {article.minutes} min read</p>
          {article.repository && <a className="text-link" href={article.repository}>Related GitHub repository</a>}
        </header>
        <div className="article-layout">
          {article.toc.length > 0 && <nav className="toc" aria-label="Table of contents">
            <h2>Contents</h2>
            <ul>{article.toc.map(({ id, text, level }) => (
              <li key={id} style={{ paddingInlineStart: `${(level - 2) * 0.7}rem` }}><a href={`#${encodeURIComponent(id)}`}>{text}</a></li>
            ))}</ul>
          </nav>}
          <div className="prose" dangerouslySetInnerHTML={{ __html: article.html }} />
        </div>
      </article>
    </StaticPage>
  )
}
