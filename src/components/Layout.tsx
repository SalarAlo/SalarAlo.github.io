import type { ReactNode } from 'react'
import { Github, Linkedin, Mail, Youtube } from 'lucide-react'
import { fullName, resumeHref, socialLinks } from '../content/site'
import { socialSymbols } from './particle-symbols'

const navigation = [
  ['Projects', 'projects', 'projects'],
  ['About', 'about', 'about'],
  ['Experience', 'experience', 'experience'],
  ['Writing', 'writing', 'writing'],
]

const socialIcons = { GitHub: Github, LinkedIn: Linkedin, YouTube: Youtube, Email: Mail }

export function SocialLinks({ particleHover = false }: { particleHover?: boolean }) {
  return (
    <ul className="social-links" aria-label="Social and contact links">
      {socialLinks.map(([label, href]) => {
        if (!href) return null
        const Icon = socialIcons[label]
        return <li key={label}><a href={href} data-particle-symbol={particleHover ? socialSymbols[label] : undefined}><Icon size={16} aria-hidden="true" />{label}</a></li>
      })}
    </ul>
  )
}

export function Header({ home = false }: { home?: boolean }) {
  const section = (id: string) => `${home ? '' : '/'}#${id}`
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header frame" id="top">
        <a className="wordmark" href={home ? '#top' : '/'}>{fullName}</a>
        <nav className="nav-primary" aria-label="Main navigation">
          {navigation.map(([label, id, symbol]) => <a key={id} href={section(id)} data-particle-symbol={home ? symbol : undefined}>{label}</a>)}
        </nav>
        <nav className="nav-secondary" aria-label="Contact and résumé">
          <a href={section('contact')} data-particle-symbol={home ? 'contact' : undefined}>Contact</a>
          <a className="nav-resume" href={resumeHref} data-particle-symbol={home ? 'resume' : undefined}>Resume</a>
        </nav>
      </header>
    </>
  )
}

export function Footer({ home = false }: { home?: boolean }) {
  return (
    <footer className="site-footer frame">
      <span>{fullName}</span>
      <a href={home ? '#top' : '/'}>{home ? 'Back to top' : 'Back to portfolio'}</a>
    </footer>
  )
}

export function Section({ id, title, split = false, children }: { id: string; title: string; split?: boolean; children: ReactNode }) {
  return (
    <section className={`section frame${split ? ' section-split' : ''}`} id={id} aria-labelledby={`${id}-title`}>
      <h2 className="section-title" id={`${id}-title`} data-reveal>{title}</h2>
      {children}
    </section>
  )
}
