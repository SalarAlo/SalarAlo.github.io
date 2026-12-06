export type SocialName = 'GitHub' | 'LinkedIn' | 'YouTube' | 'Email'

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
    GitHub: 'https://github.com/SalarAlo',
    LinkedIn: 'https://www.linkedin.com/in/salar-alo',
    YouTube: 'https://www.youtube.com/@SalarAlo08',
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
    description: 'A 3D game engine written in C++23 and OpenGL, with physically based rendering, real-time graphics, particle systems and a scene editor.',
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
    description: 'A hobby operating system developed from scratch, with an x86 bootloader, a freestanding C++ kernel and ongoing ext2 filesystem work.',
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
    description: 'A neural network library implemented from scratch in C++, with an MNIST example for handwritten digit recognition.',
    technologies: ['C++23', 'Linear algebra', 'MNIST'],
    repository: 'https://github.com/SalarAlo/neuro',
  },
]

interface Experience {
  organization: string
  role: string
  date?: string
  dateTime?: string
}

export const experience: Experience[] = [
  { organization: 'Debeka', role: 'Working Student — Generative AI', date: 'Sep 2026 – Present', dateTime: '2026-09' },
  { organization: 'University of Koblenz', role: 'Computer Science — Early Study Program', date: 'Apr 2025 – Present', dateTime: '2025-04' },
  { organization: 'Abitur', role: 'Secondary education', date: 'Expected Mar 2027', dateTime: '2027-03' },
]

export const achievements = [
  { name: 'CV-Tag 2026 Junior Award', detail: 'University of Koblenz · Awarded for Origo', year: '2026' },
  { name: 'CV Camp 2026', detail: null, year: '2026' },
  { name: 'CV Camp 2025', detail: null, year: '2025' },
]

export const statistics = [
  { value: '5,200+', label: 'YouTube subscribers', href: profile.social.YouTube },
  { value: '490+', label: 'GitHub stars', href: profile.social.GitHub ? `${profile.social.GitHub}?tab=repositories` : null },
  { value: '430+', label: 'GitHub followers', href: profile.social.GitHub ? `${profile.social.GitHub}?tab=followers` : null },
]

export const writingTopics = 'C++, systems programming, computer graphics, operating systems and artificial intelligence'
