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

const COUNT = 319
export const FRAME_SIZE = { width: 800, height: 450 }

const frameSrc = (index: number) => `/van-video/frames/${String(index).padStart(3, "0")}.webp`

/** Coarse to fine, so scrubbing works before everything has arrived: the last frame, every 32nd, every 16th, … */
function loadOrder() {
  const order = new Set([0, COUNT - 1])
  for (const stride of [32, 16, 8, 4, 2, 1]) {
    for (let index = 0; index < COUNT; index += stride) order.add(index)
  }
  return [...order]
}

export function createFramesRenderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d")
  const images: (HTMLImageElement | undefined)[] = []
  let wanted = 0
  let shown = -1
  let stopped = false

  /** Draws the loaded frame closest to the wanted one. */
  function paint() {
    for (let distance = 0; distance < COUNT; distance++) {
      const index = images[wanted - distance] ? wanted - distance : wanted + distance
      const image = images[index]
      if (!image) continue
      if (index !== shown) context?.drawImage(image, 0, 0, FRAME_SIZE.width, FRAME_SIZE.height)
      shown = index
      return
    }
  }

  async function loadFrom(queue: number[]) {
    for (let index = queue.shift(); index !== undefined && !stopped; index = queue.shift()) {
      const image = new Image()
      image.src = frameSrc(index)
      try {
        await image.decode()
      } catch {
        continue // a missing frame is covered by its neighbours
      }
      images[index] = image
      if (!stopped) paint()
    }
  }

  return {
    load() {
      const queue = loadOrder()
      for (let i = 0; i < 6; i++) void loadFrom(queue) // six downloads at a time
    },
    draw(progress: number) {
      wanted = Math.round(progress * (COUNT - 1))
      paint()
    },
    destroy() {
      stopped = true
    },
  }
}
