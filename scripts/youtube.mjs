export async function readYouTubeSubscribers(handle) {
  const key = process.env.YOUTUBE_API_KEY?.trim()
  if (!key) return undefined

  const url = new URL('https://youtube.googleapis.com/youtube/v3/channels')
  url.searchParams.set('part', 'statistics')
  url.searchParams.set('forHandle', handle)
  url.searchParams.set('fields', 'items(statistics(subscriberCount,hiddenSubscriberCount))')

  try {
    const response = await fetch(url, {
      headers: { 'X-Goog-Api-Key': key },
      redirect: 'error',
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) {
      console.warn(`YouTube subscriber lookup returned HTTP ${response.status}. Using the recorded count.`)
      return undefined
    }

    const payload = await response.json()
    const statistics = payload?.items?.[0]?.statistics
    if (statistics?.hiddenSubscriberCount !== true && typeof statistics?.subscriberCount === 'string' &&
        /^\d+$/.test(statistics.subscriberCount)) {
      const count = Number(statistics.subscriberCount)
      if (Number.isSafeInteger(count)) return count
    }
    console.warn('YouTube did not return a public subscriber count. Using the recorded count.')
  } catch {
    console.warn('YouTube subscriber lookup failed. Using the recorded count.')
  }
  return undefined
}
