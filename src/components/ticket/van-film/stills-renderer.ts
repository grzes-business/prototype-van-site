export function createStillsRenderer(stage: HTMLElement, names: readonly string[]) {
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
      names.forEach((name, index) => {
        const image = new Image(1920, 1080)
        image.alt = ""
        if (index === chapter) image.fetchPriority = "high"
        image.src = `/van-video/stills/${name}.webp`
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
