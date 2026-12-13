/**
 * Reports how far the page has scrolled through a tall section, from 0 to 1, eased so slow scrolling doesn't stutter.
 *
 * Eases near the viewport and settles at the nearest endpoint on exit. `wake` requests a measurement when something
 * other than scrolling needs a redraw.
 */
export function trackScrollProgress(section: HTMLElement, onProgress: (progress: number) => void) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  let stopped = false
  let raf = 0
  let last = 0
  let current: number | null = null

  function tick(time: number) {
    raf = 0
    const rect = section.getBoundingClientRect()
    const height = window.innerHeight
    const span = rect.height - height
    const target = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0
    const margin = window.innerWidth * 0.2
    const near = rect.bottom >= -margin && rect.top <= height + margin
    // Measure visibility in the same frame as progress. Observer notifications can arrive after a reversal.
    if (!near) {
      last = 0
      if (current !== null && current !== target) {
        current = target
        onProgress(current)
      }
      return
    }

    const elapsed = last ? Math.min(time - last, 64) : 16
    // the first report jumps straight to the scroll position (a reload mid-scroll shouldn't play from the top)
    if (current === null || reduceMotion) current = target
    // exponential easing, time constant ≈ 90 ms
    current += (target - current) * (1 - Math.exp(-elapsed / 90))
    if (Math.abs(target - current) < 0.0002) current = target

    onProgress(current)

    const moving = current !== target
    last = moving ? time : 0
    if (moving) wake()
  }

  function wake() {
    if (!raf && !stopped) raf = requestAnimationFrame(tick)
  }

  const onScreen = new IntersectionObserver(wake, { rootMargin: "20% 0px" })
  onScreen.observe(section)
  window.addEventListener("scroll", wake, { passive: true })
  window.addEventListener("resize", wake)

  return {
    wake,
    destroy() {
      stopped = true // a late wake() must not restart the loop
      cancelAnimationFrame(raf)
      onScreen.disconnect()
      window.removeEventListener("scroll", wake)
      window.removeEventListener("resize", wake)
    },
  }
}

/** Calls back once, when the element is within 2.5 screens of the viewport. Returns a function that cancels it. */
export function onceNear(element: HTMLElement, callback: () => void) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    callback()
  }, { rootMargin: "250% 0px" })
  observer.observe(element)
  return () => observer.disconnect()
}
