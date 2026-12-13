import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks } from "node:module"
import { test } from "node:test"
import { transpileModule, ModuleKind, ScriptTarget } from "typescript"

const typescript = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith(".ts") && specifier.startsWith("./") && !specifier.endsWith(".ts")) {
      return nextResolve(specifier + ".ts", context)
    }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".ts")) return nextLoad(url, context)
    const source = readFileSync(new URL(url), "utf8")
    const { outputText } = transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } })
    return { format: "module", source: outputText, shortCircuit: true }
  },
})
const { trackScrollProgress } = await import("../src/components/ticket/van-film/scroll-progress.ts")
const { createVideoRenderer } = await import("../src/components/ticket/van-film/video-renderer.ts")
const { FILM_FRAMES } = await import("../src/components/ticket/van-film/timeline.ts")
const { createFrameWatchdog } = await import("../src/components/ticket/van-film/frame-watchdog.ts")
const { createStillsRenderer } = await import("../src/components/ticket/van-film/stills-renderer.ts")
const { selectFilmRenderer } = await import("../src/components/ticket/van-film/select-renderer.ts")
const { createSafariFramesRenderer } = await import("../src/components/ticket/van-film/safari-frames-renderer.ts")
const { createFramePreloader, coarseToFine } = await import("../src/components/ticket/van-film/frame-preloader.ts")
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

const safariUA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15"

test("only standard macOS desktop Safari uses the high-resolution canvas", () => {
  const identity = userAgent => ({ userAgent, maxTouchPoints: 0 })
  assert.equal(selectFilmRenderer(identity(safariUA), false), "safari")
  assert.equal(selectFilmRenderer(identity(safariUA), true), "mobile")
  assert.equal(selectFilmRenderer({ userAgent: safariUA, maxTouchPoints: 5 }, false), "mobile")

  for (const ua of [
    safariUA.replace("Version/26.1", "Chrome/144.0.0.0"),
    safariUA.replace("Version/26.1", "Chromium/144.0.0.0"),
    safariUA.replace("Version/26.1", "Chrome/144.0.0.0 Edg/144.0.0.0"),
    safariUA.replace("Version/26.1", "Firefox/145.0"),
    safariUA.replace("Version/26.1 ", ""),
    safariUA + " DuckDuckGo/1.0",
    safariUA + " Electron/42.0",
    safariUA.replace("Macintosh; Intel Mac OS X 10_15_7", "Windows NT 10.0; Win64; x64"),
  ]) assert.equal(selectFilmRenderer(identity(ua), false), "video", ua)

  for (const device of ["iPad", "iPhone", "iPod touch"]) {
    const ua = safariUA.replace("Macintosh; Intel Mac OS X 10_15_7", device + "; CPU OS 18_0 like Mac OS X")
    assert.equal(selectFilmRenderer(identity(ua), false), "mobile", ua)
  }
})

function mockGlobals(values) {
  const originals = Object.keys(values).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(globalThis, key, { configurable: true, value })
  }
  return () => {
    for (const [key, original] of originals) {
      if (original) Object.defineProperty(globalThis, key, original)
      else Reflect.deleteProperty(globalThis, key)
    }
  }
}

const flush = () => new Promise(resolve => setImmediate(resolve))

function setupSafari(t) {
  const requests = []
  const pixels = []
  const decoded = new Set()
  let peakDecoded = 0
  let peakRequests = 0
  let activeRequests = 0
  let deferDecode = false
  let finishDecode
  const document = Object.assign(new EventTarget(), { hidden: false })
  const restore = mockGlobals({
    document,
    fetch: (url, { signal }) => new Promise((resolve, reject) => {
      const index = Number(url.match(/\/(\d{3})\.webp$/)[1])
      assert.match(url, /^\/van-video\/safari-frames\//)
      peakRequests = Math.max(peakRequests, ++activeRequests)
      const request = {
        index,
        signal,
        pending: true,
        finish(ok = true) {
          if (!request.pending) return
          request.pending = false
          activeRequests--
          if (signal.aborted) reject(signal.reason)
          else resolve({ ok, blob: async () => ({ index }) })
        },
      }
      signal.addEventListener("abort", () => request.finish(), { once: true })
      requests.push(request)
    }),
    createImageBitmap: async ({ index }) => {
      if (deferDecode) {
        deferDecode = false
        await new Promise(resolve => { finishDecode = resolve })
      }
      decoded.add(index)
      peakDecoded = Math.max(peakDecoded, decoded.size)
      return { index, close() { decoded.delete(index) } }
    },
  })
  const canvas = Object.assign(new EventTarget(), {
    getContext: () => ({ drawImage: (bitmap, ...bounds) => {
      assert.deepEqual(bounds, [0, 0, 1920, 1080])
      pixels.push(bitmap.index)
    } }),
  })
  const status = { expect: t.mock.fn(), ready: t.mock.fn(), fail: t.mock.fn() }
  const wake = t.mock.fn()
  const renderer = createSafariFramesRenderer(canvas, status, wake)
  t.after(() => { renderer.destroy(); restore() })
  return {
    ...renderer, canvas, status, wake, requests, pixels, decoded,
    get peakDecoded() { return peakDecoded },
    get peakRequests() { return peakRequests },
    deferDecode() { deferDecode = true },
    finishDecode() { finishDecode() },
    setHidden(hidden) {
      document.hidden = hidden
      document.dispatchEvent(new Event("visibilitychange"))
    },
    async settle(ok = true) {
      while (requests.some(request => request.pending)) {
        for (const request of requests) request.finish(ok)
        await flush()
      }
    },
  }
}

test("Safari loads around scroll progress and paints exact samples in both directions", async t => {
  const film = setupSafari(t)
  film.draw(185 / FILM_FRAMES)
  assert.equal(film.requests.length, 0)
  film.load()
  assert.equal(film.canvas.width, 1920)
  assert.equal(film.canvas.height, 1080)
  assert.equal(film.requests[0].index, 62)
  const neighbor = film.requests.find(request => request.index !== 62)
  neighbor.finish()
  await flush()
  assert.equal(film.pixels.at(-1), neighbor.index)
  await film.settle()
  assert.equal(film.pixels.at(-1), 62)
  assert.ok(film.requests.length <= 8)

  for (const [progress, frame] of [
    [0, 0], [1 / 318, 1], [2 / 318, 2], [3 / 318, 3], [2 / 318, 2],
    [395 / FILM_FRAMES, 132], [612 / FILM_FRAMES, 204], [785 / FILM_FRAMES, 261],
    [1, 318], [0.75, 239], [0.5, 159], [0, 0],
  ]) {
    film.draw(progress)
    await film.settle()
    assert.equal(film.pixels.at(-1), frame, String(progress))
  }
  assert.ok(film.peakRequests <= 4)
  assert.ok(film.peakDecoded <= 12)
  film.destroy()
  assert.equal(film.decoded.size, 0)
  assert.equal(film.canvas.width, 0)
})

test("jumping or hiding cancels stale requests and closes late decodes", async t => {
  const film = setupSafari(t)
  film.load()
  film.deferDecode()
  const [decoding, ...stale] = film.requests
  decoding.finish()
  await flush()
  film.draw(1)
  await flush()
  assert.ok(stale.every(request => request.signal.aborted))
  assert.equal(film.requests[4].index, 318)
  assert.ok(film.requests.filter(request => request.pending).length <= 3)

  film.setHidden(true)
  film.finishDecode()
  await flush()
  assert.equal(film.decoded.size, 0)
  assert.equal(film.pixels.length, 0)
  assert.ok(film.requests.every(request => request.signal.aborted))
  const count = film.requests.length
  film.draw(0.5)
  assert.equal(film.requests.length, count)
  film.setHidden(false)
  assert.equal(film.wake.mock.callCount(), 1)
  assert.equal(film.requests.length, count)
  film.draw(0.5)
  assert.equal(film.requests[count].index, 159)
  await film.settle()
  assert.equal(film.pixels.at(-1), 159)
  assert.equal(film.status.fail.mock.callCount(), 0)
})

test("a missing independent image stays covered by a neighboring frame", async t => {
  const film = setupSafari(t)
  film.load()
  film.requests[0].finish(false)
  await film.settle()
  assert.equal(film.pixels.at(-1), 1)
  assert.ok(film.status.ready.mock.callCount() > 0)
  assert.equal(film.status.fail.mock.callCount(), 0)
  film.canvas.dispatchEvent(new Event("contextlost"))
  assert.equal(film.status.fail.mock.callCount(), 1)
})

test("watchdog defers a stall offscreen and in a hidden tab, then starts the full-size stills", async t => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const document = Object.assign(new EventTarget(), { hidden: false })
  const names = ["walkaround", "pop-top", "bike-rack", "awning", "annex"]
  const images = []
  let intersection
  const restore = mockGlobals({
    document,
    window: { innerHeight: 900 },
    IntersectionObserver: class {
      constructor(callback) { intersection = callback }
      observe() {}
      disconnect() {}
    },
    Image: class {
      constructor(width, height) { Object.assign(this, { width, height }) }
      async decode() {}
      setAttribute() { this.active = true }
      removeAttribute() { this.active = false }
    },
  })
  const stage = { hidden: true, append: image => images.push(image), replaceChildren: () => { images.length = 0 } }
  const stills = createStillsRenderer(stage, names)
  const fail = t.mock.fn(() => stills.load(3))
  const watchdog = createFrameWatchdog({ getBoundingClientRect: () => ({ top: 0, bottom: 900 }) }, fail)
  t.after(() => { watchdog.destroy(); stills.destroy(); restore() })
  watchdog.expect()
  t.mock.timers.tick(10000)
  assert.equal(fail.mock.callCount(), 0)
  document.hidden = true
  intersection([{ isIntersecting: true }])
  t.mock.timers.tick(10000)
  assert.equal(fail.mock.callCount(), 0)
  document.hidden = false
  document.dispatchEvent(new Event("visibilitychange"))
  t.mock.timers.tick(5999)
  assert.equal(fail.mock.callCount(), 0)
  t.mock.timers.tick(1)
  await flush()
  assert.equal(fail.mock.callCount(), 1)
  assert.equal(stage.hidden, false)
  assert.deepEqual(images.map(image => image.src), names.map(name => "/van-video/stills/" + name + ".webp"))
  assert.ok(images.every(image => image.width === 1920 && image.height === 1080))
  assert.equal(images.findIndex(image => image.active), 3)
  stills.draw(1)
  assert.equal(images.findIndex(image => image.active), 1)
})

test("the preloader fetches every frame once, coarse to fine, and only stop() cancels it", async t => {
  const order = coarseToFine(319)
  assert.equal(order.length, 319)
  assert.equal(new Set(order).size, 319)
  assert.deepEqual(order.slice(0, 3), [0, 32, 64])

  const requests = []
  const restore = mockGlobals({
    fetch: (url, { signal }) => new Promise((resolve, reject) => {
      const request = { url, signal, resolve: () => resolve({ ok: true, blob: async () => ({ url }) }) }
      signal.addEventListener("abort", () => reject(signal.reason), { once: true })
      requests.push(request)
    }),
  })
  t.after(restore)

  const preloader = createFramePreloader(40, index => `/f/${index}`)
  preloader.start()
  preloader.start()
  assert.deepEqual(requests.map(r => r.url), ["/f/0", "/f/32", "/f/16", "/f/8"])
  while (requests.some(r => !r.done)) {
    for (const r of requests.filter(r => !r.done)) { r.done = true; r.resolve() }
    await flush()
  }
  assert.equal(requests.length, 40)
  assert.equal(new Set(requests.map(r => r.url)).size, 40)
  assert.ok(requests.every(r => !r.signal.aborted))
  assert.deepEqual(preloader.get(39), { url: "/f/39" })

  preloader.stop()
  assert.equal(preloader.get(39), undefined)
  assert.ok(requests.every(r => r.signal.aborted))
})

test("Safari paints preloaded frames without requesting them again", async t => {
  const pixels = []
  const restore = mockGlobals({
    document: Object.assign(new EventTarget(), { hidden: false }),
    fetch: () => assert.fail("a preloaded frame must not be fetched"),
    createImageBitmap: async blob => ({ index: blob.index, close() {} }),
  })
  const canvas = Object.assign(new EventTarget(), {
    getContext: () => ({ drawImage: bitmap => pixels.push(bitmap.index) }),
  })
  const status = { expect: t.mock.fn(), ready: t.mock.fn(), fail: t.mock.fn() }
  const renderer = createSafariFramesRenderer(canvas, status, t.mock.fn(), index => ({ index }))
  t.after(() => { renderer.destroy(); restore() })
  renderer.draw(185 / FILM_FRAMES)
  renderer.load()
  for (let i = 0; i < 5; i++) await flush()
  assert.ok(pixels.includes(Math.round(185 / FILM_FRAMES * 318)))
  assert.equal(status.fail.mock.callCount(), 0)
})
