const CONCURRENCY = 4
const STEPS = [32, 16, 8, 4, 2, 1]

/** Frame indexes coarse to fine: every 32nd first, then the gaps, so any scroll position soon has a near frame. */
export function coarseToFine(count: number) {
  const order: number[] = []
  const seen = new Set<number>()
  for (const step of STEPS) {
    for (let index = 0; index < count; index += step) {
      if (seen.has(index)) continue
      seen.add(index)
      order.push(index)
    }
  }
  return order
}

/**
 * Downloads every frame of a sequence once and keeps the compressed bytes in memory.
 * Unlike the renderer's own requests, these are never canceled by scrolling, so a fast or
 * reversed scroll on a first visit doesn't throw away frames that were halfway downloaded.
 */
export function createFramePreloader(count: number, url: (index: number) => string) {
  const frames = new Map<number, Blob>()
  const order = coarseToFine(count)
  const controller = new AbortController()
  let next = 0
  let started = false

  async function worker() {
    while (next < order.length && !controller.signal.aborted) {
      const index = order[next++]
      try {
        const response = await fetch(url(index), { signal: controller.signal, cache: "force-cache" })
        if (!response.ok) continue
        const blob = await response.blob()
        if (!controller.signal.aborted) frames.set(index, blob)
      } catch {
        // The renderer fetches a missing frame itself when it needs it.
      }
    }
  }

  return {
    start() {
      if (started) return
      started = true
      for (let i = 0; i < CONCURRENCY; i++) void worker()
    },
    get: (index: number) => frames.get(index),
    stop() {
      controller.abort()
      frames.clear()
    },
  }
}
