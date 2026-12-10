import { useEffect } from 'react'
import { ArrowDown, ArrowUpRight, ChevronDown } from 'lucide-react'
import { Footer, Header, Section, SocialLinks } from './components/Layout'
import ParticleArtwork from './components/ParticleArtwork'
import ParticleSculpture from './components/ParticleSculpture'
import Statistics from './components/Statistics'
import { articlePath, formatDate, type ArticleSummary } from './content/articles'
import { achievements, emailHref, experience, fullName, profile, projects, resumeHref, writingTopics } from './content/site'
import { observeScrollReveals } from './scroll-reveal'

export function ExperienceList({ detailed = false }: { detailed?: boolean }) {
  return (
    <ol className="experience-list">
      {experience.map(({ organization, role, date, dateTime, resumeDetail }) => (
        <li key={organization} data-reveal>
          <div>
            <h3>{organization}</h3><p>{role}</p>
            {detailed && resumeDetail && <p className="experience-detail">{resumeDetail}</p>}
          </div>
          {date && <time dateTime={dateTime}>{date}</time>}
        </li>
      ))}
    </ol>
  )
}

export function AchievementsList() {
  return (
    <ul className="achievement-list">
      {achievements.map(({ name, detail }) => (
        <li key={name}><h4>{name}</h4>{detail && <p>{detail}</p>}</li>
      ))}
    </ul>
  )
}

function Projects() {
  return (
    <Section id="projects" title="Selected projects">
      <div className="project-list">
        {projects.map(({ name, sculpture, field, description, technologies, repository, image }) => (
          <article className="project" key={name} aria-labelledby={`${sculpture}-title`}>
            <div className="project-preview" data-reveal>
              <ParticleSculpture kind={sculpture} reveal={false} />
            </div>
            <div className="project-content" data-reveal>
              <p className="project-field">{field}</p>
              <h3 id={`${sculpture}-title`}>{name}</h3>
              <p className="project-description">{description}</p>
              <ul className="technologies" aria-label={`${name} technologies`}>
                {technologies.map(technology => <li key={technology}>{technology}</li>)}
              </ul>
              {(repository || image) && (
                <div className="project-actions">
                  {repository && <a className="project-link" href={repository}>
                    View repository<span className="visually-hidden"> for {name}</span><ArrowUpRight size={14} aria-hidden="true" />
                  </a>}
                  {image && (
                    <details className="project-screenshots">
                      <summary className="project-link">Screenshots<ChevronDown size={14} aria-hidden="true" /></summary>
                      <figure className="project-image">
                        <a href={image.src} aria-label={`View the full-size ${name} screenshot`}>
                          <img src={image.src} srcSet={image.small ? `${image.small} 720w, ${image.src} 1440w` : undefined}
                            sizes="(max-width: 640px) 92vw, (max-width: 1380px) 44vw, 630px" width={image.width} height={image.height}
                            alt={image.alt} loading="lazy" decoding="async" />
                        </a>
                        <figcaption>{image.caption}{image.detail && <a className="text-link" href={image.detail}>Materials screenshot</a>}</figcaption>
                      </figure>
                    </details>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </Section>
  )
}

export default function App({ articles, youtubeSubscribers }: { articles: ArticleSummary[]; youtubeSubscribers?: number }) {
  useEffect(observeScrollReveals, [])

  return (
    <>
      <Header home />
      <main id="main" tabIndex={-1}>
        <section className="hero frame" aria-labelledby="name">
          <div className="hero-content">
            <h1 id="name">{fullName}</h1>
            <p className="hero-role">{profile.role}</p>
            <p className="hero-intro">{profile.introduction}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#projects" data-particle-symbol="projects">View projects<ArrowDown size={15} aria-hidden="true" /></a>
              <a className="button" href={resumeHref} data-particle-symbol="resume">Resume</a>
            </div>
            <div className="hero-footer" data-reveal><SocialLinks particleHover /></div>
          </div>
          <ParticleArtwork />
        </section>

        <Projects />

        <Section id="about" title="About" split>
          <div className="section-content about-content" data-reveal>
            <p className="about-lead">{profile.about}</p>
            <p className="about-context">{profile.aboutContext}</p>
            <dl className="interests">
              <dt>Interests</dt>
              <dd>
                <ul role="list">
                  {profile.interests.map(interest => <li key={interest}>{interest}</li>)}
                </ul>
              </dd>
            </dl>
          </div>
          <ParticleSculpture kind="about" />
        </Section>

        <Section id="experience" title="Experience & education" split>
          <div className="section-content">
            <ExperienceList />
            <aside className="experience-achievements" aria-labelledby="achievements-title" data-reveal>
              <h3 id="achievements-title">Achievements</h3>
              <AchievementsList />
            </aside>
          </div>
          <ParticleSculpture kind="experience" />
        </Section>

        <Section id="open-source" title="Open source & YouTube">
          <p className="body-copy" data-reveal>I share my projects on GitHub and make programming videos on YouTube.</p>
          <Statistics youtubeSubscribers={youtubeSubscribers} />
          <p className="small-note" data-reveal>{youtubeSubscribers === undefined
            ? 'The YouTube figure was previously recorded. GitHub counts refresh when available.'
            : 'YouTube updates daily. GitHub counts refresh when available.'}</p>
        </Section>

        <Section id="writing" title="Writing" split>
          <div className="section-content" data-reveal>
            <p className="body-copy">Technical writing on {writingTopics}.</p>
            {articles.length ? (
              <ul className="article-index">
                {articles.map(({ slug, title, date, minutes, description }) => (
                  <li key={slug}>
                    <h3><a className="text-link" href={articlePath(slug)}>{title}</a></h3>
                    <p>{description}</p>
                    <p className="small-note"><time dateTime={date}>{formatDate(date)}</time> · {minutes} min read</p>
                  </li>
                ))}
              </ul>
            ) : <p className="empty-state">No articles published yet.</p>}
          </div>
          <ParticleSculpture kind="writing" />
        </Section>

        <Section id="contact" title="Contact" split>
          <div className="section-content" data-reveal>
            <p className="body-copy">For professional opportunities, collaborations, sponsorships and business inquiries.</p>
            {emailHref && <a className="contact-email text-link" href={emailHref}>{profile.businessEmail}</a>}
            <SocialLinks />
          </div>
          <ParticleSculpture kind="contact" />
        </Section>
      </main>
      <Footer home />
    </>
  )
}
