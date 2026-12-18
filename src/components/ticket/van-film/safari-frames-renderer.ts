import type { FrameStatus } from "./frame-watchdog"
import { SAMPLED_FRAME_COUNT } from "./timeline"

const WIDTH = 1920
const HEIGHT = 1080
const LAST_FRAME = SAMPLED_FRAME_COUNT - 1
const MAX_IN_FLIGHT = 4
const MAX_CACHED = 8
const USABLE_DISTANCE = 2
const OFFSETS = [0, 1, 2, -1, 3, -2, 4]

/**
 * Independent WebPs from public/van-video/van.mp4, retaining source frames 0, 3, …, 954 at 1920×1080.
 * ffmpeg -i public/van-video/van.mp4 -vf "select='not(mod(n\,3))'" -vsync vfr -c:v libwebp -quality 90 \
 *   -compression_level 6 -start_number 0 public/van-video/safari-frames/%03d.webp
 */
export const safariFrameUrl = (index: number) => `/van-video/safari-frames/${String(index).padStart(3, "0")}.webp`

/** `preloaded` returns a frame's bytes if the background preloader already has them, so no request is needed. */
export function createSafariFramesRenderer(
  canvas: HTMLCanvasElement,
  status: FrameStatus,
  wake: () => void,
  preloaded?: (index: number) => Blob | undefined,
) {
  const decoded = new Map<number, ImageBitmap>()
  const loading = new Map<number, AbortController>()
  const failed = new Set<number>()
  let context: CanvasRenderingContext2D | null = null
  let wanted = 0
  let shown = -1
  let direction = 1
  let stopped = false
  let awaitingProgress = false

  const distance = (index: number) => Math.abs(index - wanted)

  function paint() {
    if (!context) return
    // The canvas can keep displaying a frame even after its bitmap is evicted.
    let nearest = shown
    let candidate: ImageBitmap | undefined
    for (const [index, bitmap] of decoded) {
      if (nearest >= 0 && distance(index) >= distance(nearest)) continue
      nearest = index
      candidate = bitmap
    }

    if (candidate) {
      try {
        context.drawImage(candidate, 0, 0, WIDTH, HEIGHT)
      } catch {
        status.fail()
        return
      }
      shown = nearest
    }

    if (shown >= 0 && distance(shown) <= USABLE_DISTANCE) status.ready()
    else status.expect()
  }

  async function loadFrame(index: number, controller: AbortController) {
    const { signal } = controller
    try {
      let blob = preloaded?.(index)
      if (!blob) {
        const response = await fetch(safariFrameUrl(index), { signal, cache: "force-cache" })
        if (!response.ok) throw new Error(`Could not load van frame ${index}`)
        blob = await response.blob()
      }
      if (signal.aborted) return
      // An in-progress browser decode may still finish after a scroll jump or teardown.
      const bitmap = await createImageBitmap(blob)
      if (signal.aborted) {
        bitmap.close()
        return
      }

      if (decoded.size >= MAX_CACHED) {
        let farthest = index
        for (const cached of decoded.keys()) {
          if (farthest === index || distance(cached) > distance(farthest)) farthest = cached
        }
        decoded.get(farthest)?.close()
        decoded.delete(farthest)
      }
      decoded.set(index, bitmap)
    } catch {
      if (!signal.aborted) failed.add(index)
    } finally {
      // Keep canceled requests in the concurrency budget until they actually settle.
      loading.delete(index)
      update()
    }
  }

  function update() {
    if (stopped || !context || document.hidden || awaitingProgress) return
    const queue = OFFSETS.map(offset => wanted + direction * offset)
      .filter(index => index >= 0 && index <= LAST_FRAME)
    for (const [index, controller] of loading) {
      if (!queue.includes(index)) controller.abort()
    }
    for (const index of failed) {
      if (!queue.includes(index)) failed.delete(index)
    }

    paint()
    if (stopped) return

    for (const index of queue) {
      if (loading.size >= MAX_IN_FLIGHT) break
      if (index === shown || decoded.has(index) || loading.has(index) || failed.has(index)) continue
      const controller = new AbortController()
      loading.set(index, controller)
      void loadFrame(index, controller)
    }
  }

  function onVisibilityChange() {
    awaitingProgress = true
    if (document.hidden) {
      for (const controller of loading.values()) controller.abort()
      failed.clear()
    } else {
      // Measure the current scroll position before restarting work.
      wake()
    }
  }

  return {
    load() {
      if (stopped) return
      try {
        canvas.width = WIDTH
        canvas.height = HEIGHT
        context = canvas.getContext("2d")
      } catch {
        // The stills can render when a canvas context is unavailable.
      }
      if (!context || typeof createImageBitmap !== "function") {
        status.fail()
        return
      }
      canvas.addEventListener("contextlost", status.fail)
      document.addEventListener("visibilitychange", onVisibilityChange)
      update()
    },
    draw(progress: number) {
      if (stopped || document.hidden) return
      const index = Math.round(progress * LAST_FRAME)
      if (index === wanted && !awaitingProgress) return
      if (index !== wanted) direction = Math.sign(index - wanted)
      wanted = index
      awaitingProgress = false
      update()
    },
    destroy() {
      stopped = true
      canvas.removeEventListener("contextlost", status.fail)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      for (const controller of loading.values()) controller.abort()
      for (const bitmap of decoded.values()) bitmap.close()
      decoded.clear()
      context = null
      canvas.width = 0
      canvas.height = 0
    },
  }
}
