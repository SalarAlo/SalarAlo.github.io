export function observeScrollReveals() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const items = [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
    .filter(element => element.getBoundingClientRect().top >= window.innerHeight)
  const observer = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      const element = target as HTMLElement
      element.dataset.reveal = 'shown'
      observer.unobserve(target)
    }
  }, { rootMargin: '0px 0px -14px' })

  for (const element of items) {
    element.dataset.reveal = 'pending'
    observer.observe(element)
  }

  return () => {
    observer.disconnect()
    for (const element of items) element.dataset.reveal = ''
  }
}
