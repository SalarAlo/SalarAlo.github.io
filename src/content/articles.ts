export interface ArticleSummary {
  slug: string
  title: string
  description: string
  date: string
  minutes: number
}

export interface Article extends ArticleSummary {
  repository?: string
  toc: { id: string; text: string; level: number }[]
  html: string
}

export const articlePath = (slug: string) => `/writing/${slug}/`
export const formatDate = (date: string) => new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeZone: 'UTC',
}).format(new Date(date))
