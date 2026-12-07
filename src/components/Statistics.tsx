import { useEffect, useMemo, useRef } from 'react'
import { getGitHubCount } from '../content/github'
import { getStatistics } from '../content/site'

const duration = 1500

export default function Statistics({ youtubeSubscribers }: { youtubeSubscribers?: number }) {
  const counters = useMemo(() => getStatistics(youtubeSubscribers).map(({ value, suffix = '', fractionDigits = 0, ...statistic }) => {
    const formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    })
    const format = (number: number, ending = suffix) => formatter.format(number) + ending
    return { ...statistic, value, suffix, format, precision: 10 ** fractionDigits }
  }), [youtubeSubscribers])
  const list = useRef<HTMLDListElement>(null)

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (!list.current) return

    const values = new Map([...list.current.querySelectorAll<HTMLElement>('[data-count-value]')]
      .map((element, index) => {
        const counter = counters[index]
        const state = { ...counter, visible: false, ready: !counter.github }
        return [element, state] as const
      }))
    const running = new Map<HTMLElement, number>()
    const requests = new AbortController()
    let disposed = false
    let allowMotion = !motion.matches && 'IntersectionObserver' in window
    let frame = 0

    function animate(now: number) {
      for (const [element, start] of running) {
        const { value, precision, format, suffix } = values.get(element)!
        const progress = Math.max(0, Math.min(1, (now - start) / duration))
        const eased = 1 - (1 - progress) ** 3
        const current = progress === 1 ? value : Math.floor(value * eased * precision) / precision
        const text = format(current, suffix)
        if (element.textContent !== text) element.textContent = text
        if (progress === 1) running.delete(element)
      }
      frame = running.size ? requestAnimationFrame(animate) : 0
    }

    function start(element: HTMLElement) {
      const { visible, ready, value, format, suffix } = values.get(element)!
      if (!allowMotion) {
        element.textContent = format(value, suffix)
      } else if (ready && visible) {
        running.set(element, performance.now())
        if (!frame) frame = requestAnimationFrame(animate)
      }
    }

    const observer = allowMotion ? new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!allowMotion || !isIntersecting) continue
        observer?.unobserve(target)
        const element = target as HTMLElement
        values.get(element)!.visible = true
        start(element)
      }
    }, { threshold: 0.01 }) : null

    const timeout = window.setTimeout(() => requests.abort(), 2800)
    const pending = Array.from(values, async ([element, counter]) => {
      if (allowMotion) element.textContent = counter.format(0)
      observer?.observe(element)
      if (!counter.github) return
      const count = await getGitHubCount(counter.github, requests.signal).catch(() => null)
      if (disposed) return
      if (count !== null) {
        counter.value = count
        counter.suffix = ''
        if (element.nextElementSibling) element.nextElementSibling.textContent = counter.format(count, '')
      }
      counter.ready = true
      if (allowMotion) element.textContent = counter.format(0, counter.suffix)
      start(element)
    })
    void Promise.all(pending).then(() => window.clearTimeout(timeout))

    function finish() {
      allowMotion = false
      observer?.disconnect()
      cancelAnimationFrame(frame)
      frame = 0
      running.clear()
      for (const [element, counter] of values) element.textContent = counter.format(counter.value, counter.suffix)
    }

    function updateMotion() {
      if (motion.matches) finish()
    }

    motion.addEventListener('change', updateMotion)
    return () => {
      disposed = true
      requests.abort()
      window.clearTimeout(timeout)
      motion.removeEventListener('change', updateMotion)
      finish()
    }
  }, [counters])

  return (
    <dl className="statistics" data-reveal ref={list}>
      {counters.map(({ label, value, href, format }) => (
        <div key={label}>
          <dt>{href ? <a href={href} className="text-link">{label}</a> : label}</dt>
          <dd><span aria-hidden="true" data-count-value>{format(value)}</span><span className="visually-hidden">{format(value)}</span></dd>
        </div>
      ))}
    </dl>
  )
}
