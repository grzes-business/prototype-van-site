/**
 * Phones and tablets: shows the film by drawing images on a <canvas>.
 *
 * Seeking a video is fast on desktop but uneven on phones: iOS Safari, Chrome and Firefox on Android all scrub it
 * differently, often lagging well behind the finger. Drawing a decoded image is the same everywhere.
 *
 * public/van-video/frames holds every 3rd frame of the MP4 at 800×450, ~2.5 MB in total. To regenerate them:
 *   ffmpeg -i van.mp4 -vf "select='not(mod(n\,3))',scale=800:450" -vsync vfr -c:v libwebp -quality 62 \
 *     -compression_level 6 -start_number 0 frames/%03d.webp
 */

import type { FrameStatus } from "./frame-watchdog"
import { SAMPLED_FRAME_COUNT as COUNT } from "./timeline"
// The initial pass loads every 32nd frame, so the closest one can be 16 away.
const COARSE_STRIDE = 32
export const FRAME_SIZE = { width: 800, height: 450 }

const frameSrc = (index: number) => `/van-video/frames/${String(index).padStart(3, "0")}.webp`

/** Coarse to fine, so scrubbing works before everything has arrived: the last frame, every 32nd, every 16th, … */
function loadOrder() {
  const order = new Set([0, COUNT - 1])
  for (const stride of [COARSE_STRIDE, 16, 8, 4, 2, 1]) {
    for (let index = 0; index < COUNT; index += stride) order.add(index)
  }
  return [...order]
}

export function createFramesRenderer(canvas: HTMLCanvasElement, status: FrameStatus) {
  let context: CanvasRenderingContext2D | null = null
  const loading = new Set<HTMLImageElement>()
  const images: (HTMLImageElement | undefined)[] = []
  let wanted = 0
  let shown = -1
  let stopped = false
  let workers = 0

  /** Draws the loaded frame closest to the wanted one. */
  function paint() {
    if (!context || stopped) return
    for (let distance = 0; distance < COUNT; distance++) {
      const index = images[wanted - distance] ? wanted - distance : wanted + distance
      const image = images[index]
      if (!image) continue
      if (index !== shown) {
        try {
          context.drawImage(image, 0, 0, FRAME_SIZE.width, FRAME_SIZE.height)
        } catch {
          status.fail()
          return
        }
        shown = index
      }
      if (distance <= COARSE_STRIDE / 2) status.ready()
      else status.expect()
      return
    }
    status.expect()
  }

  async function loadFrom(queue: number[]) {
    for (let index = queue.shift(); index !== undefined && !stopped; index = queue.shift()) {
      const image = new Image()
      loading.add(image)
      image.src = frameSrc(index)
      try {
        await image.decode()
      } catch {
        continue // a missing frame is covered by its neighbours
      } finally {
        loading.delete(image)
      }
      if (stopped) return
      images[index] = image
      paint()
    }
    if (--workers === 0 && shown === -1 && !stopped) status.fail()
  }

  return {
    load() {
      try {
        context = canvas.getContext("2d")
      } catch {
        // An unavailable context takes the same path as a lost context.
      }
      if (!context) {
        status.fail()
        return
      }
      canvas.addEventListener("contextlost", status.fail)
      status.expect()
      const queue = loadOrder()
      workers = 6
      for (let i = 0; i < workers; i++) void loadFrom(queue) // six downloads at a time
    },
    draw(progress: number) {
      wanted = Math.round(progress * (COUNT - 1))
      paint()
    },
    destroy() {
      stopped = true
      canvas.removeEventListener("contextlost", status.fail)
      for (const image of loading) image.removeAttribute("src")
      loading.clear()
      images.length = 0
    },
  }
}
