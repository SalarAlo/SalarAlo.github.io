import { useEffect } from 'react'
import { Footer, Header, Section, SocialLinks } from './components/Layout'
import ParticleArtwork from './components/ParticleArtwork'
import ParticleSculpture from './components/ParticleSculpture'
import Statistics from './components/Statistics'
import { articlePath, formatDate, type ArticleSummary } from './content/articles'
import { achievements, emailHref, experience, profile, projects, resumeHref, writingTopics } from './content/site'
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
          <article className={`project${image ? ' project-featured' : ''}`} key={name}>
            <div className="project-title" data-reveal>
              <p>{field}</p>
              <h3>{name}</h3>
            </div>
            <div className="project-details" data-reveal>
              <p>{description}</p>
              <ul className="technologies" aria-label={`${name} technologies`}>
                {technologies.map(technology => <li key={technology}>{technology}</li>)}
              </ul>
              {repository && <a className="text-link" href={repository}>View repository<span className="visually-hidden"> for {name}</span></a>}
            </div>
            <ParticleSculpture kind={sculpture} />
            {image && (
              <figure className="project-image" data-reveal>
                <a href={image.src} aria-label={`View the full-size ${name} screenshot`}>
                  <img src={image.src} srcSet={image.small ? `${image.small} 720w, ${image.src} 1440w` : undefined}
                    sizes="(max-width: 760px) 92vw, (max-width: 1400px) 61vw, 830px" width={image.width} height={image.height}
                    alt={image.alt} loading="lazy" decoding="async" />
                </a>
                <figcaption>{image.caption}{image.detail && <a className="text-link" href={image.detail}>Second screenshot</a>}</figcaption>
              </figure>
            )}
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
            <h1 id="name">{profile.firstName}<br /><span>{profile.lastName}</span></h1>
            <p className="hero-roles">{profile.roles.map((role, index) => (
              <span key={role}>{index > 0 && <span className="role-dot" aria-hidden="true">·</span>}{role}</span>
            ))}</p>
            <p className="hero-intro">{profile.introduction}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#projects" data-particle-symbol="projects">View Projects</a>
              <a className="button" href={resumeHref} data-particle-symbol="resume">Resume</a>
            </div>
          </div>
          <ParticleArtwork />
          <div className="hero-footer" data-reveal><SocialLinks particleHover /></div>
        </section>

        <Section id="about" title="About">
          <div className="about-layout">
            <ParticleSculpture kind="about" />
            <div className="about-copy" data-reveal>
              <p className="body-copy">{profile.about}</p>
              <div className="side-note">
                <h3>Interests</h3>
                <p>{profile.interests.join(' · ')}</p>
              </div>
            </div>
          </div>
        </Section>

        <Projects />

        <Section id="experience" title="Experience & education">
          <div className="experience-layout">
            <div>
              <ExperienceList />
              <aside className="experience-achievements" aria-labelledby="achievements-title" data-reveal>
                <h3 id="achievements-title">Achievements</h3>
                <AchievementsList />
              </aside>
            </div>
            <ParticleSculpture kind="experience" />
          </div>
        </Section>

        <Section id="open-source" title="Open source & YouTube">
          <p className="body-copy" data-reveal>I share my projects on GitHub and make programming videos on YouTube.</p>
          <Statistics youtubeSubscribers={youtubeSubscribers} />
          <p className="small-note" data-reveal>{youtubeSubscribers === undefined
            ? 'The YouTube figure was previously recorded. GitHub counts refresh when available.'
            : 'YouTube updates daily. GitHub counts refresh when available.'}</p>
        </Section>

        <Section id="writing" title="Writing">
          <div className="writing-layout">
            <div data-reveal>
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
          </div>
        </Section>

        <Section id="contact" title="Contact">
          <div className="contact-layout">
            <div data-reveal>
              <p className="body-copy">For professional opportunities, collaborations, sponsorships and business inquiries.</p>
              {emailHref && <a className="contact-email text-link" href={emailHref}>{profile.businessEmail}</a>}
              <SocialLinks />
            </div>
            <ParticleSculpture kind="contact" />
          </div>
        </Section>
      </main>
      <Footer home />
    </>
  )
}
