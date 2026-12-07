export function documentHtml(template, { head, body }, { summaries, mathCss, youtubeSubscribers } = {}) {
  const articleIndex = summaries?.length
    ? `<script type="application/json" id="article-index">${JSON.stringify(summaries).replaceAll('<', '\\u003c')}</script>`
    : ''
  const subscriberCount = Number.isSafeInteger(youtubeSubscribers)
    ? `<script type="application/json" id="youtube-subscriber-count">${youtubeSubscribers}</script>`
    : ''

  return template
    .replace(/<!--head-->\s*<title>Salar Alo<\/title>/, () => head + (mathCss ? `<link rel="stylesheet" href="${mathCss}">` : ''))
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>${articleIndex}${subscriberCount}`)
}
