import { githubUsername } from './site'

const userEndpoint = `https://api.github.com/users/${encodeURIComponent(githubUsername)}`

async function get(path: string, signal: AbortSignal) {
  const response = await fetch(userEndpoint + path, { signal })
  if (!response.ok) throw new Error('GitHub statistics are unavailable.')
  return response
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export async function getGitHubCount(kind: 'stars' | 'followers', signal: AbortSignal) {
  if (kind === 'followers') {
    const response = await get('', signal)
    const profile = await response.json() as { followers?: unknown }
    if (!isCount(profile?.followers)) throw new Error('GitHub returned an invalid follower count.')
    return profile.followers
  }

  const pageSize = 100
  let total = 0
  for (let page = 1; ; page++) {
    const response = await get(`/repos?type=owner&sort=full_name&per_page=${pageSize}&page=${page}`, signal)
    const repositories = await response.json() as { fork?: boolean; stargazers_count?: unknown }[]
    if (!Array.isArray(repositories)) throw new Error('GitHub returned an invalid repository list.')
    for (const repository of repositories) {
      if (typeof repository?.fork !== 'boolean' || !isCount(repository.stargazers_count)) {
        throw new Error('GitHub returned an invalid repository count.')
      }
      if (!repository.fork) total += repository.stargazers_count
    }
    if (repositories.length < pageSize) return total
  }
}
