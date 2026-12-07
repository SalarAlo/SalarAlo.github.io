export type SocialName = 'GitHub' | 'LinkedIn' | 'YouTube' | 'Email'
export const githubUsername = 'SalarAlo'
export const youtubeHandle = '@SalarAlo08'

interface Profile {
  firstName: string
  lastName: string
  url: string
  location: string
  roles: string[]
  introduction: string
  about: string
  interests: string[]
  businessEmail: string | null
  resumeUrl: string | null
  social: Record<Exclude<SocialName, 'Email'>, string | null>
}

export const profile: Profile = {
  firstName: 'Salar',
  lastName: 'Alo',
  url: 'https://salaralo.com',
  location: 'Koblenz, Germany',
  roles: ['Software Developer', 'Computer Science Student', 'Content Creator'],
  introduction: 'Software developer working primarily with C++, systems programming, computer graphics and artificial intelligence. Currently working in Generative AI at Debeka and studying computer science through the early-study program at the University of Koblenz.',
  about: 'I work in Generative AI at Debeka and study computer science at the University of Koblenz through its early-study program. My open-source projects span game engine development, operating systems, language interpreters and neural networks.',
  interests: ['Programming', 'Piano', 'Volleyball', 'Mathematics'],
  businessEmail: 'contact.salaralo@gmail.com',
  resumeUrl: null,
  social: {
    GitHub: `https://github.com/${githubUsername}`,
    LinkedIn: 'https://www.linkedin.com/in/salar-alo',
    YouTube: `https://www.youtube.com/${youtubeHandle}`,
  },
}

export const fullName = `${profile.firstName} ${profile.lastName}`
export const emailHref = profile.businessEmail ? `mailto:${profile.businessEmail}` : null
export const resumeHref = profile.resumeUrl ?? '/resume/'
export const socialLinks = Object.entries({ ...profile.social, Email: emailHref }) as [SocialName, string | null][]

export interface Project {
  name: string
  sculpture: 'origo' | 'tunaos' | 'noct' | 'neuro'
  field: string
  description: string
  technologies: string[]
  repository: string | null
  image?: { src: string; small?: string; width: number; height: number; alt: string; caption: string; detail?: string }
}

export const projects: Project[] = [
  {
    name: 'Origo',
    sculpture: 'origo',
    field: 'Computer graphics',
    description: 'A 3D game engine written in C++23 and OpenGL, with physically based rendering, resource management, particle systems and a scene editor.',
    technologies: ['C++23', 'OpenGL', 'GLSL', 'Linux'],
    repository: 'https://github.com/SalarAlo/origo',
    image: {
      src: '/images/origo-editor.webp',
      small: '/images/origo-editor-720.webp',
      width: 1440,
      height: 775,
      alt: 'Origo scene editor showing a particle system above a perspective grid.',
      caption: 'Origo scene editor · Salar Alo',
      detail: '/images/origo-materials.webp',
    },
  },
  {
    name: 'TunaOS',
    sculpture: 'tunaos',
    field: 'Operating systems',
    description: 'A hobby operating system built from scratch, with a multistage x86 BIOS bootloader, a freestanding C++ kernel, process and heap management, keyboard input and an ext2 filesystem.',
    technologies: ['x86', 'C++', 'NASM', 'ext2'],
    repository: null,
  },
  {
    name: 'Noct',
    sculpture: 'noct',
    field: 'Programming languages',
    description: 'A custom interpreted programming language with an interpreter written in C++.',
    technologies: ['C++', 'Interpreters'],
    repository: 'https://github.com/SalarAlo/noct',
  },
  {
    name: 'Neuro',
    sculpture: 'neuro',
    field: 'Machine learning',
    description: 'A C++ neural network library implemented from scratch, with forward propagation, backpropagation and stochastic gradient descent. Includes training and evaluation on MNIST.',
    technologies: ['C++23', 'Linear algebra', 'MNIST'],
    repository: 'https://github.com/SalarAlo/neuro',
  },
]

interface Experience {
  organization: string
  role: string
  date?: string
  dateTime?: string
  resumeDetail?: string
}

export const experience: Experience[] = [
  { organization: 'Debeka', role: 'Working Student — Generative AI', date: 'Sep 2026 – Present', dateTime: '2026-09' },
  { organization: 'University of Koblenz', role: 'Computer Science — Early Study Program', date: 'Apr 2025 – Present', dateTime: '2025-04',
    resumeDetail: 'University coursework alongside secondary school. Expected program completion in March or April 2027.' },
  { organization: 'Rhein-Wied-Gymnasium', role: 'Abitur', date: 'Expected Mar 2027', dateTime: '2027-03',
    resumeDetail: 'Enrolled in September 2018. Focus on mathematics, computer science and English, with a current grade average of 1.0 on the German scale.' },
]

export const achievements = [
  { name: 'CV-Tag 2026 Junior Award', detail: 'Awarded for Origo · University of Koblenz · Jul 2026' },
  { name: 'CV Camp 2026 — First Place', detail: 'Presentation on rendering techniques · Jun 2026' },
  { name: 'CV Camp 2025 — First Place', detail: 'Developed and presented an evolution simulation · Jun 2025' },
]

export const resumeSkills = [
  { label: 'Primary languages', value: 'C++, Python, Haskell' },
  { label: 'Other languages', value: 'Rust, x86 Assembly, C#, Java, JavaScript, Lua' },
  { label: 'Tools and technologies', value: 'Arch Linux, Git, CMake, Make, GDB, OpenGL, Neovim' },
  { label: 'Focus areas', value: 'Systems programming, computer graphics, programming languages, machine learning' },
  { label: 'Spoken languages', value: 'German, English' },
]
interface Statistic {
  label: string
  value: number
  href: string | null
  suffix?: string
  fractionDigits?: number
  github?: 'stars' | 'followers'
}

export function getStatistics(youtubeSubscribers?: number): Statistic[] {
  const subscribers = youtubeSubscribers ?? 5200
  return [
    { value: subscribers, suffix: subscribers >= 1000 ? '+' : '', label: 'YouTube subscribers', href: profile.social.YouTube },
    { value: 490, suffix: '+', github: 'stars', label: 'GitHub stars', href: profile.social.GitHub ? `${profile.social.GitHub}?tab=repositories` : null },
    { value: 430, suffix: '+', github: 'followers', label: 'GitHub followers', href: profile.social.GitHub ? `${profile.social.GitHub}?tab=followers` : null },
  ]
}

export const writingTopics = 'C++, systems programming, computer graphics, operating systems and artificial intelligence'
