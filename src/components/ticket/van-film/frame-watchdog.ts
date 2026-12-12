const STARTUP_TIMEOUT = 6000
const STALL_TIMEOUT = 4000

export type FrameStatus = {
  expect: () => void
  ready: () => void
  fail: () => void
}

/** Time spent waiting for a usable frame while the media can actually be seen. */
export function createFrameWatchdog(media: HTMLElement, onFailure: () => void) {
  let visible = false
  let waiting = false
  let hasFrame = false
  let stopped = false
  let timeout: ReturnType<typeof setTimeout> | undefined

  function clearDeadline() {
    clearTimeout(timeout)
    timeout = undefined
  }

  function destroy() {
    stopped = true
    clearDeadline()
    observer.disconnect()
    document.removeEventListener("visibilitychange", updateDeadline)
  }

  function fail() {
    if (stopped) return
    destroy()
    onFailure()
  }

  function updateDeadline() {
    if (stopped || !waiting || !visible || document.hidden) {
      clearDeadline()
    } else {
      // Changing the requested frame must not extend an existing deadline.
      timeout ??= setTimeout(() => {
        timeout = undefined
        const rect = media.getBoundingClientRect()
        // The intersection observer may not have delivered an exit yet.
        if (!document.hidden && rect.bottom > 0 && rect.top < window.innerHeight) fail()
      }, hasFrame ? STALL_TIMEOUT : STARTUP_TIMEOUT)
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    updateDeadline()
  })
  observer.observe(media)
  document.addEventListener("visibilitychange", updateDeadline)

  return {
    expect() {
      waiting = true
      updateDeadline()
    },
    ready() {
      hasFrame = true
      waiting = false
      clearDeadline()
    },
    fail,
    destroy,
  }
}
