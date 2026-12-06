export function documentHtml(template, { head, body }, { summaries, mathCss } = {}) {
  const articleIndex = summaries?.length
    ? `<script type="application/json" id="article-index">${JSON.stringify(summaries).replaceAll('<', '\\u003c')}</script>`
    : ''

  return template
    .replace(/<!--head-->\s*<title>Salar Alo<\/title>/, () => head + (mathCss ? `<link rel="stylesheet" href="${mathCss}">` : ''))
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>${articleIndex}`)
}
