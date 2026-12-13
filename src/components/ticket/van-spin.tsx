"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"

import { createFrameWatchdog } from "@/components/ticket/van-film/frame-watchdog"
import { createFramesRenderer, FRAME_SIZE } from "@/components/ticket/van-film/frames-renderer"
import { createFramePreloader } from "@/components/ticket/van-film/frame-preloader"
import { createSafariFramesRenderer, safariFrameUrl } from "@/components/ticket/van-film/safari-frames-renderer"
import { selectFilmRenderer } from "@/components/ticket/van-film/select-renderer"
import { onceNear, trackScrollProgress } from "@/components/ticket/van-film/scroll-progress"
import { createStillsRenderer } from "@/components/ticket/van-film/stills-renderer"
import { FILM_FRAMES, SAMPLED_FRAME_COUNT } from "@/components/ticket/van-film/timeline"
import { createVideoRenderer } from "@/components/ticket/van-film/video-renderer"
import { PRICES } from "@/lib/pricing"

/**
 * The van film, scrubbed by scroll: a full turn, the roof lifting, a turn to the back, the bike rack appearing, a turn
 * to the awning side, the awning unrolling and finally the tent.
 *
 * The section is many screens tall and its content is sticky. van-film/scroll-progress turns the scroll position into a
 * number from 0 to 1, and a renderer shows that point of the film: video or a canvas image sequence.
 */

/** First frame of each chapter in the film, and the copy shown while it plays. */
const CHAPTERS = [
  { from: 0, still: "walkaround", label: "Wokół", title: "Jeden van, z każdej strony", note: "Automat, 2.0 diesel, jazda do 5 osób" },
  { from: 185, still: "pop-top", label: "Dach", title: "Dach podnoszony", note: "4 miejsca do spania, układ 2×2" },
  { from: 395, still: "bike-rack", label: "Rowery", title: "Rowery na klapie", note: "2 na klapie lub 4 na haku" },
  { from: 612, still: "awning", label: "Markiza", title: "Rozwijana markiza", note: "W standardzie, cień i miejsce przy vanie" },
  { from: 785, still: "annex", label: "Przedsionek", title: "Przedsionek 3×3 m", note: `Opcjonalnie, ${PRICES.tentPerDay} zł za dobę` },
] as const

const FILM_CLASS = "van-film absolute left-1/2 top-1/2 -z-10 aspect-video w-[min(100%,calc(100svh*16/9))] -translate-x-1/2 -translate-y-1/2"
const FILM_LABEL = "Biały van z podnoszonym dachem: obrót, otwarcie dachu, bagażnik na rowery, markiza i przedsionek"
const STARTS = CHAPTERS.map((chapter) => chapter.from / FILM_FRAMES)

/** How full a chapter's progress bar is, worked out in CSS from --progress on the bars' container. */
function barFill(index: number) {
  const start = STARTS[index]
  const length = (STARTS[index + 1] ?? 1) - start
  return { "--fill": `clamp(0, (var(--progress, 0) - ${start}) / ${length}, 1)` } as CSSProperties
}

export function VanSpin() {
  const sectionRef = useRef<HTMLElement>(null)
  const stillsRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const barsRef = useRef<HTMLDivElement>(null)
  const [chapter, setChapter] = useState(0)

  useEffect(() => {
    const section = sectionRef.current
    const stills = stillsRef.current
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!section || !stills || !video || !canvas) return

    const route = selectFilmRenderer(navigator, window.matchMedia("(pointer: coarse), (max-width: 767px)").matches)
    video.hidden = route !== "video"
    canvas.hidden = route === "video"

    let currentChapter = 0
    let fallback: ReturnType<typeof createStillsRenderer> | undefined
    const watchdog = createFrameWatchdog(route === "video" ? video : canvas, () => {
      renderer.destroy()
      preloader?.stop()
      video.hidden = true
      canvas.hidden = true
      fallback = createStillsRenderer(stills, CHAPTERS.map(({ still }) => still))
      fallback.load(currentChapter)
    })
    const wake = () => scroll.wake()
    // Safari downloads the whole sequence in the background, so scrolling reads frames from memory.
    const preloader = route === "safari" ? createFramePreloader(SAMPLED_FRAME_COUNT, safariFrameUrl) : undefined
    const renderer = route === "video"
      ? createVideoRenderer(video, watchdog, wake)
      : route === "safari"
        ? createSafariFramesRenderer(canvas, watchdog, wake, preloader?.get)
        : createFramesRenderer(canvas, watchdog)
    const scroll = trackScrollProgress(section, (progress) => {
      currentChapter = STARTS.findLastIndex((start) => progress >= start)
      if (fallback) fallback.draw(currentChapter)
      else renderer.draw(progress)
      barsRef.current?.style.setProperty("--progress", String(progress))
      setChapter(currentChapter)
    })
    // The film is several MB, so it waits until the section is close.
    const cancelLoad = onceNear(section, () => {
      preloader?.start()
      renderer.load()
    })

    return () => {
      cancelLoad()
      preloader?.stop()
      scroll.destroy()
      watchdog.destroy()
      if (fallback) fallback.destroy()
      else renderer.destroy()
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
            <span className="inline-block min-w-[2ch] text-right tabular-nums">{String(chapter + 1).padStart(2, "0")}</span>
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
          aria-label={FILM_LABEL}
          role="img"
          className={FILM_CLASS}
        />
        <canvas
          ref={canvasRef}
          hidden
          width={FRAME_SIZE.width}
          height={FRAME_SIZE.height}
          role="img"
          aria-label={FILM_LABEL}
          className={FILM_CLASS}
        />
        <div ref={stillsRef} hidden role="img" aria-label={FILM_LABEL} className={`${FILM_CLASS} van-stills`} />
        <div className="min-h-0 flex-1" />

        <div className="flex items-end justify-between gap-6">
          <ul className="relative m-0 h-[64px] min-w-0 flex-1 list-none p-0">
            {CHAPTERS.map((caption, index) => (
              <li key={caption.title} data-on={index === chapter} className="spin-cap">
                <strong className="block text-[24px] font-semibold leading-tight">{caption.title}</strong>
                <span className="text-[18px] opacity-80">
                  {caption.note}
                  {index === CHAPTERS.length - 1 && <> · <a href="#van" tabIndex={index === chapter ? 0 : -1} className="underline underline-offset-4">dodaj do biletu</a></>}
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
          {CHAPTERS.map((item, index) => (
            <div key={item.label} className="min-h-0 min-w-0 flex-1">
              <div className="h-[6px] bg-moss max-md:h-full max-md:bg-paper/20">
                <div data-fill style={barFill(index)} className="h-full origin-left [transform:scaleX(var(--fill,0))] bg-lime max-md:origin-top max-md:[transform:scaleY(var(--fill,0))]" />
              </div>
              <span className="mt-1.5 block truncate text-[13px] uppercase tracking-wide opacity-70 max-md:hidden">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
