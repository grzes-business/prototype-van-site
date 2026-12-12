import { frameSrc, FRAME_SIZE } from "./frames-renderer"

export function createStillsRenderer(stage: HTMLElement, frames: readonly number[]) {
  const images: HTMLImageElement[] = []
  const decoded = new Set<number>()
  let target = 0
  let shown = -1
  let stopped = false

  function reveal(index: number) {
    if (index === shown) return
    images[shown]?.removeAttribute("data-on")
    images[index].setAttribute("data-on", "")
    shown = index
    stage.hidden = false
  }

  return {
    load(chapter: number) {
      target = chapter
      frames.forEach((frame, index) => {
        const image = new Image(FRAME_SIZE.width, FRAME_SIZE.height)
        image.alt = ""
        image.src = frameSrc(frame)
        images.push(image)
        stage.append(image)
        void image.decode().then(() => {
          if (stopped) return
          decoded.add(index)
          if (index === target || shown === -1) reveal(index)
        }, () => {
          // Keep the last usable still if this chapter's image is unavailable.
        })
      })
    },
    draw(chapter: number) {
      target = chapter
      if (decoded.has(chapter)) reveal(chapter)
    },
    destroy() {
      stopped = true
      stage.hidden = true
      for (const image of images) image.removeAttribute("src")
      stage.replaceChildren()
    },
  }
}
