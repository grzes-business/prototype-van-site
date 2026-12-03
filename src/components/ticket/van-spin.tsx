"use client"

import { useEffect, useRef } from "react"

import { PRICES } from "@/lib/pricing"

/**
 * The van film, scrubbed by scroll.
 *
 * One render (955 frames at 30 fps): a full turn, the roof lifting, a turn to the back, the bike rack
 * appearing, a turn to the awning side, the awning unrolling and finally the tent. Scroll position maps to the
 * video's currentTime, eased so slow scrolling doesn't stutter between frames.
 *
 * One opaque H.264 MP4 for every browser, with the section's background colour (#0f1f10, `forest`) baked in. Chrome and
 * Firefox decode it in hardware and seek in ~5 ms; the transparent VP9 alpha WebM it replaced took ~9 ms and Safari's
 * HEVC alpha came out blocky. Encoded with a keyframe every 6 frames, which is what makes seeking cheap enough to
 * scrub; a normal web encode (a keyframe every few seconds) can't. If the section's background colour changes,
 * re-render the MP4 (public/van-video/van.webm is the transparent version, kept for that case).
 *
 * Phones and tablets get a WebP frame sequence on a canvas instead (public/van-video/frames: every 3rd frame of the
 * MP4 at 800×450, ~2.5 MB in total). Seeking a video is fast on desktop but uneven on phones: iOS Safari, Chrome and
 * Firefox on Android all scrub it differently, often lagging well behind the finger. Drawing a decoded image is the
 * same everywhere. The frames load coarse to fine (every 32nd first), so scrubbing works before they've all arrived.
 * To regenerate them from the MP4:
 *   ffmpeg -i van.mp4 -vf "select='not(mod(n\,3))',scale=800:450" -vsync vfr -c:v libwebp -quality 62 \
 *     -compression_level 6 -start_number 0 frames/%03d.webp
 *
 * The captions are aligned to the render's own timeline (frame numbers at 30 fps, see CHAPTERS).
 */

const FRAMES = 955

/** First frame of each chapter in the render, and the copy shown while it plays. */
const CHAPTERS = [
  { from: 0, label: "Wokół", title: "Jeden van, z każdej strony", note: "Automat, 2.0 diesel, jazda do 5 osób" },
  { from: 185, label: "Dach", title: "Dach podnoszony", note: "4 miejsca do spania, układ 2×2" },
  { from: 395, label: "Rowery", title: "Rowery na klapie", note: "2 na klapie lub 4 na haku" },
  { from: 612, label: "Markiza", title: "Rozwijana markiza", note: "W standardzie, cień i miejsce przy vanie" },
  { from: 785, label: "Przedsionek", title: "Przedsionek 3×3 m", note: `Opcjonalnie, ${PRICES.tentPerDay} zł za dobę` },
] as const

const STARTS = CHAPTERS.map((chapter) => chapter.from / FRAMES)

const SRC = "/van-video/van.mp4"

/** The canvas version for touch devices: frame i of the sequence is frame i × 3 of the film. */
const SEQUENCE = { count: 319, width: 800, height: 450 }
const frameSrc = (index: number) => `/van-video/frames/${String(index).padStart(3, "0")}.webp`

/** Coarse to fine: the first and last frame, every 32nd, then every 16th, … then the rest, each frame once. */
function loadOrder(count: number) {
  const order = [0, count - 1]
  const seen = new Set(order)
  for (const stride of [32, 16, 8, 4, 2, 1]) {
    for (let index = 0; index < count; index += stride) {
      if (!seen.has(index)) {
        seen.add(index)
        order.push(index)
      }
    }
  }
  return order
}

export function VanSpin() {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stepRef = useRef<HTMLSpanElement>(null)
  const barsRef = useRef<HTMLDivElement>(null)
  const capsRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!section || !video || !canvas) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const useFrames = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches
    video.hidden = useFrames
    canvas.hidden = !useFrames
    const context = useFrames ? canvas.getContext("2d") : null
    const images: (HTMLImageElement | null)[] = new Array(SEQUENCE.count).fill(null)
    let shown = -1
    let stopped = false
    const captions = Array.from(capsRef.current?.children ?? []) as HTMLElement[]
    const bars = Array.from(barsRef.current?.querySelectorAll<HTMLElement>("[data-fill]") ?? [])

    let visible = false
    let raf = 0
    let last = 0
    let current = -1
    let drawn = -1
    let chapter = -1

    function progress() {
      const rect = section!.getBoundingClientRect()
      const span = rect.height - window.innerHeight
      return span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0
    }

    function paintUi(p: number) {
      let index = 0
      for (let i = 0; i < STARTS.length; i++) if (p >= STARTS[i]) index = i
      if (index !== chapter) {
        chapter = index
        if (stepRef.current) stepRef.current.textContent = String(index + 1).padStart(2, "0")
        captions.forEach((caption, i) => {
          const on = i === index
          caption.dataset.on = String(on)
          caption.querySelectorAll("a").forEach((link) => { link.tabIndex = on ? 0 : -1 })
        })
      }
      bars.forEach((bar, i) => {
        const end = i + 1 < STARTS.length ? STARTS[i + 1] : 1
        const fill = Math.min(1, Math.max(0, (p - STARTS[i]) / (end - STARTS[i])))
        bar.style.setProperty("--fill", String(fill))
      })
    }

    function nearestLoaded(index: number) {
      for (let distance = 0; distance < SEQUENCE.count; distance++) {
        if (images[index - distance]) return index - distance
        if (images[index + distance]) return index + distance
      }
      return -1
    }

    function drawFrame(p: number) {
      const index = nearestLoaded(Math.round(p * (SEQUENCE.count - 1)))
      if (index < 0 || index === shown || !context) return
      context.drawImage(images[index]!, 0, 0, SEQUENCE.width, SEQUENCE.height)
      shown = index
    }

    // six requests at a time, coarse to fine; a frame that lands nearer the scroll position than the one on screen
    // is drawn straight away
    function loadFrames() {
      const queue = loadOrder(SEQUENCE.count)
      const next = () => {
        const index = queue.shift()
        if (index === undefined || stopped) return
        const image = new Image()
        image.decoding = "async"
        image.src = frameSrc(index)
        image.decode().then(() => {
          if (stopped) return
          images[index] = image
          const want = Math.round(Math.max(current, 0) * (SEQUENCE.count - 1))
          if (shown < 0 || Math.abs(index - want) < Math.abs(shown - want)) {
            shown = -1
            drawFrame(Math.max(current, 0))
          }
        }, () => {}).finally(next)
      }
      for (let i = 0; i < 6; i++) next()
    }

    function tick(time: number) {
      raf = 0
      const dt = last ? Math.min(time - last, 64) : 16
      last = time
      const target = progress()
      if (current < 0) current = target
      // exponential easing toward the scroll position; time constant ≈ 90 ms
      current = reduce ? target : current + (target - current) * (1 - Math.exp(-dt / 90))
      if (Math.abs(target - current) < 0.0002) current = target

      if (useFrames) {
        if (current !== drawn) {
          drawFrame(current)
          paintUi(current)
          drawn = current
        }
        if (visible && current !== target) raf = requestAnimationFrame(tick)
        else last = 0
        return
      }

      if (current !== drawn) {
        const duration = video!.duration
        // seek in whole frames, and don't queue a new seek while the last one is still decoding
        const ready = video!.readyState >= 1 && Number.isFinite(duration) && duration > 0
        if (ready && !video!.seeking) {
          const frame = Math.round(current * (FRAMES - 1))
          const at = Math.min(duration - 0.001, (frame + 0.5) / FRAMES * duration)
          if (Math.abs(video!.currentTime - at) > 1e-4) video!.currentTime = at
          drawn = current
        }
        paintUi(current)
      }
      // keep going while easing or while a seek is pending; with no usable video (still loading, or failed)
      // wait for its events instead of spinning every frame
      const pending = current !== target || (drawn !== current && video!.readyState >= 1 && !video!.error)
      if (visible && pending) raf = requestAnimationFrame(tick)
      else last = 0
    }

    function wake() {
      if (!raf && visible) raf = requestAnimationFrame(tick)
    }

    // the film, only once the section is a couple of screens away: it's ~8 MB
    // and scrubbing needs all of it, so it shouldn't compete with the hero at page load
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      if (useFrames) return loadFrames()
      video.src = SRC
      video.load()
    }, { rootMargin: "250% 0px" })
    near.observe(section)

    // iOS won't buffer a video that has never played; a muted play/pause primes it (blocked in Low Power Mode, harmlessly)
    // (play() moves the playhead a little, so the frame is re-seeked afterwards)
    const prime = () => {
      video.play().then(() => {
        video.pause()
        drawn = -1
        wake()
      }, () => {})
    }
    video.addEventListener("loadedmetadata", prime, { once: true })
    video.addEventListener("loadedmetadata", wake)
    video.addEventListener("seeked", wake)
    video.addEventListener("loadeddata", wake)

    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    }, { rootMargin: "20% 0px" })
    onScreen.observe(section)

    // start at the current scroll position (after a reload mid-scroll) without easing in from the top
    paintUi(progress())
    window.addEventListener("scroll", wake, { passive: true })
    window.addEventListener("resize", wake)

    return () => {
      stopped = true
      cancelAnimationFrame(raf)
      onScreen.disconnect()
      near.disconnect()
      video.removeEventListener("loadedmetadata", prime)
      video.removeEventListener("loadedmetadata", wake)
      video.removeEventListener("seeked", wake)
      video.removeEventListener("loadeddata", wake)
      window.removeEventListener("scroll", wake)
      window.removeEventListener("resize", wake)
    }
  }, [])

  return (
    <section ref={sectionRef} aria-label="Van z każdej strony" className="section relative h-[1100vh] max-md:h-[600vh]">
      <div className="sticky top-0 isolate flex h-svh flex-col px-(--gutter) pt-[clamp(20px,5svh,56px)] pb-[clamp(16px,4svh,40px)] max-md:pb-[84px]">
        <div className="flex items-end justify-between gap-6">
          <h2 className="display section-title">
            Obejdź go
            <br />
            dookoła
          </h2>
          <p aria-hidden="true" className="display m-0 text-[clamp(56px,9vw,136px)] leading-[.85] text-lime">
            <span ref={stepRef} className="inline-block min-w-[2ch] text-right tabular-nums">01</span>
            <span className="text-[.4em] text-paper/60">/0{CHAPTERS.length}</span>
          </p>
        </div>

        {/* the film fills the whole stage; the headline and captions sit over its empty corners */}
        <video
          ref={videoRef}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          aria-label="Biały van z podnoszonym dachem: obrót, otwarcie dachu, bagażnik na rowery, markiza i przedsionek"
          role="img"
          className="van-film absolute left-1/2 top-1/2 -z-10 aspect-video w-[min(100%,calc(100svh*16/9))] -translate-x-1/2 -translate-y-1/2"
        />
        <canvas
          ref={canvasRef}
          hidden
          width={SEQUENCE.width}
          height={SEQUENCE.height}
          role="img"
          aria-label="Biały van z podnoszonym dachem: obrót, otwarcie dachu, bagażnik na rowery, markiza i przedsionek"
          className="van-film absolute left-1/2 top-1/2 -z-10 aspect-video w-[min(100%,calc(100svh*16/9))] -translate-x-1/2 -translate-y-1/2"
        />
        <div className="min-h-0 flex-1" />

        <div className="flex items-end justify-between gap-6">
          <ul ref={capsRef} className="relative m-0 h-[64px] min-w-0 flex-1 list-none p-0">
            {CHAPTERS.map((caption, index) => (
              <li key={caption.title} data-on={index === 0 ? "true" : "false"} className="spin-cap">
                <strong className="block text-[24px] font-semibold leading-tight">{caption.title}</strong>
                <span className="text-[18px] opacity-80">
                  {caption.note}
                  {index === CHAPTERS.length - 1 && <> · <a href="#van" tabIndex={index === 0 ? 0 : -1} className="underline underline-offset-4">dodaj do biletu</a></>}
                </span>
              </li>
            ))}
          </ul>
          <p className="m-0 shrink-0 text-[16px] opacity-80 max-md:hidden">Przewijaj, żeby zobaczyć dalej</p>
        </div>
        {/* progress: a row under the captions on desktop, a column down the right edge on phones, where it follows the scroll */}
        <div
          ref={barsRef}
          className="mt-4 flex gap-1.5 max-md:absolute max-md:top-[30%] max-md:right-(--gutter) max-md:bottom-[30%] max-md:mt-0 max-md:w-[6px] max-md:flex-col"
          aria-hidden="true"
        >
          {CHAPTERS.map((chapter) => (
            <div key={chapter.label} className="min-h-0 min-w-0 flex-1">
              <div className="h-[6px] bg-moss max-md:h-full max-md:bg-paper/20">
                <div data-fill className="h-full origin-left [transform:scaleX(var(--fill,0))] bg-lime max-md:origin-top max-md:[transform:scaleY(var(--fill,0))]" />
              </div>
              <span className="mt-1.5 block truncate text-[13px] uppercase tracking-wide opacity-70 max-md:hidden">{chapter.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
