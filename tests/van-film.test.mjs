import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import { test } from "node:test"
import { transpileModule, ModuleKind } from "typescript"

const typescript = registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith(".ts")) return nextLoad(url, context)
    const source = readFileSync(new URL(url), "utf8")
    const { outputText } = transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext } })
    return { format: "module", source: outputText, shortCircuit: true }
  },
})
const { trackScrollProgress } = await import("../src/components/ticket/van-film/scroll-progress.ts")
const { createVideoRenderer, FILM_FRAMES } = await import("../src/components/ticket/van-film/video-renderer.ts")
typescript.deregister()

function setupVideo(t) {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const status = { expect: t.mock.fn(), ready: t.mock.fn(), fail: t.mock.fn() }
  const wake = t.mock.fn()
  const seeks = []
  let currentTime = -1
  let callback
  const video = Object.assign(new EventTarget(), {
    HAVE_CURRENT_DATA: 2,
    duration: FILM_FRAMES / 30,
    readyState: 2,
    seeking: false,
    requestVideoFrameCallback(next) { callback = next; return 1 },
    cancelVideoFrameCallback() { callback = undefined },
    load() {},
    pause() {},
    removeAttribute() {},
  })
  Object.defineProperty(video, "currentTime", {
    get: () => currentTime,
    set(time) {
      currentTime = time
      seeks.push(Math.floor(time * 30))
      video.seeking = true
    },
  })
  const document = Object.assign(new EventTarget(), { hidden: false })
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document")
  Object.defineProperty(globalThis, "document", { configurable: true, value: document })
  const renderer = createVideoRenderer(video, status, wake)
  renderer.load()
  t.after(() => {
    renderer.destroy()
    if (originalDocument) Object.defineProperty(globalThis, "document", originalDocument)
    else Reflect.deleteProperty(globalThis, "document")
  })
  return {
    ...renderer, status, seeks, wake,
    setHidden(hidden) {
      document.hidden = hidden
      document.dispatchEvent(new Event("visibilitychange"))
    },
    settle() { video.seeking = false },
    seeked() { video.dispatchEvent(new Event("seeked")) },
    present(frame) { callback(0, { mediaTime: frame / 30 }) },
  }
}

for (const endpoint of [0, 1]) {
  const endFrame = endpoint * (FILM_FRAMES - 1)
  test(`re-entry from endpoint ${endpoint} advances after the native seek settles without a notification`, t => {
    const video = setupVideo(t)
    video.draw(endpoint)
    // The video settled offscreen, with no seeked event or compositor callback delivered yet.
    video.settle()
    video.draw(0.5)
    assert.deepEqual(video.seeks, [endFrame, 477])

    // A late event and stale endpoint presentation cannot confirm the new seek.
    video.seeked()
    video.present(endFrame)
    assert.equal(video.status.ready.mock.callCount(), 0)
    video.settle()
    video.present(477)
    video.seeked()
    assert.equal(video.status.ready.mock.callCount(), 1)
  })

  test(`endpoint ${endpoint} returns from an adjacent retry to the requested frame`, t => {
    const video = setupVideo(t)
    const adjacent = endpoint === 0 ? 1 : endFrame - 1
    video.draw(endpoint)
    video.settle()
    video.seeked()
    t.mock.timers.tick(180)
    video.draw(endpoint)
    assert.deepEqual(video.seeks, [endFrame, adjacent])

    video.settle()
    video.present(adjacent)
    video.seeked()
    video.draw(endpoint)
    assert.deepEqual(video.seeks, [endFrame, adjacent, endFrame])
    video.settle()
    video.seeked()
    video.present(endFrame)
    assert.equal(video.status.ready.mock.callCount(), 1)
  })
}

test("returning to the tab replaces a stalled seek and confirms the current scroll frame", t => {
  const video = setupVideo(t)
  video.draw(0.5)
  video.setHidden(true)
  t.mock.timers.tick(180)
  video.draw(0.75)
  assert.deepEqual(video.seeks, [477])

  const wakesBeforeReturn = video.wake.mock.callCount()
  video.setHidden(false)
  assert.equal(video.wake.mock.callCount(), wakesBeforeReturn + 1)
  video.draw(0.75)
  assert.deepEqual(video.seeks, [477, 716])
  video.settle()
  video.present(477)
  assert.equal(video.status.ready.mock.callCount(), 0)
  video.present(716)
  assert.equal(video.status.ready.mock.callCount(), 1)
})

test("scroll re-entry reports current geometry with a delayed observer exit", t => {
  let top = 0
  let observerCallback
  let nextFrame
  let time = 0
  const reports = []
  const window = Object.assign(new EventTarget(), {
    innerWidth: 1000, innerHeight: 1000, matchMedia: () => ({ matches: true }),
  })
  const browser = {
    window,
    IntersectionObserver: class {
      constructor(callback) { observerCallback = callback }
      observe() {}
      disconnect() {}
    },
    requestAnimationFrame(callback) { nextFrame = callback; return 1 },
    cancelAnimationFrame() { nextFrame = undefined },
  }
  const globals = Object.entries(browser).map(([key, value]) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    return [key, original]
  })
  const scroll = trackScrollProgress({
    getBoundingClientRect: () => ({ top, bottom: top + 9000, height: 9000 }),
  }, progress => reports.push(progress))
  t.after(() => {
    scroll.destroy()
    for (const [key, original] of globals) {
      if (original) Object.defineProperty(globalThis, key, original)
      else Reflect.deleteProperty(globalThis, key)
    }
  })
  const paint = () => {
    const frame = nextFrame
    nextFrame = undefined
    frame?.(time += 16)
  }
  observerCallback([{ isIntersecting: true }])
  paint()
  for (const [outside, inside, endpoint, expected] of [
    [-10500, -4000, 1, 0.5],
    [1400, -2000, 0, 0.25],
  ]) {
    top = outside
    window.dispatchEvent(new Event("scroll"))
    paint()
    assert.equal(reports.at(-1), endpoint)
    observerCallback([{ isIntersecting: false }])
    top = inside
    window.dispatchEvent(new Event("scroll"))
    scroll.wake()
    paint()
    assert.equal(reports.at(-1), expected)
    observerCallback([{ isIntersecting: true }])
    paint()
  }
})
