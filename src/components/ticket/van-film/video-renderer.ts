/**
 * Desktop: shows the film by seeking a <video>.
 *
 * One opaque H.264 MP4 for every browser, with the section's background colour (#0f1f10, `forest`) baked in. Chrome and
 * Firefox decode it in hardware and seek in ~5 ms; the transparent VP9 alpha WebM it replaced took ~9 ms and Safari's
 * HEVC alpha came out blocky. Encoded with a keyframe every 6 frames, which is what makes seeking cheap enough to
 * scrub; a normal web encode (a keyframe every few seconds) can't. If the section's background colour changes,
 * re-render the MP4 (public/van-video/van.webm is the transparent version, kept for that case).
 */

import type { FrameStatus } from "./frame-watchdog"

const SRC = "/van-video/van.mp4"
const PRESENTATION_GRACE = 180

/** Frames in the film, at 30 fps. */
export const FILM_FRAMES = 955

/** Wake the scroll tracker when the video can accept its next seek. */
export function createVideoRenderer(video: HTMLVideoElement, status: FrameStatus, wake: () => void) {
  const hasFrameCallback = typeof video.requestVideoFrameCallback === "function"
  let callbackId = 0
  let stopped = false
  let priming = false
  let wanted = -1
  let seek: { frame: number; time: number; frameDuration: number; probe: boolean } | undefined
  let waiting = false
  let presentedTime = -Infinity
  let retry = false
  let resuming = false
  let retryTimer: ReturnType<typeof setTimeout> | undefined

  function confirmFrame() {
    if (resuming || !waiting || !seek || video.seeking || video.readyState < video.HAVE_CURRENT_DATA) return
    if (seek.probe && seek.frame !== wanted) return
    if (Math.abs(video.currentTime - seek.time) >= seek.frameDuration * 0.5) return
    if (hasFrameCallback && Math.abs(presentedTime - seek.frame * seek.frameDuration) >= seek.frameDuration * 0.75) return

    waiting = false
    retry = false
    clearTimeout(retryTimer)
    status.ready()
    wake()
  }

  function onFrame(_: number, { mediaTime }: VideoFrameCallbackMetadata) {
    if (stopped) return
    presentedTime = mediaTime
    confirmFrame()
    callbackId = video.requestVideoFrameCallback(onFrame)
  }

  function onData() {
    confirmFrame()
    wake()
  }

  function onVisibilityChange() {
    clearTimeout(retryTimer)
    if (document.hidden) return

    // A backgrounded tab can keep a native seek pending and drop its frame callback.
    resuming = true
    retry = false
    presentedTime = -Infinity
    if (seek) status.expect()
    if (hasFrameCallback) {
      video.cancelVideoFrameCallback(callbackId)
      callbackId = video.requestVideoFrameCallback(onFrame)
    }
    wake()
  }

  // A muted play/pause primes buffering on iOS. Start seeking once the playhead stops.
  function prime() {
    priming = true
    void video.play().then(() => {
      if (!stopped) video.pause()
    }, () => {
      // Autoplay can be blocked even while seeking is supported.
    }).then(() => {
      if (stopped) return
      priming = false
      wake()
    })
  }

  video.addEventListener("loadedmetadata", prime, { once: true })
  video.addEventListener("loadeddata", onData)
  video.addEventListener("canplay", onData)
  video.addEventListener("seeked", onData)
  video.addEventListener("error", status.fail)

  return {
    load() {
      status.expect()
      document.addEventListener("visibilitychange", onVisibilityChange)
      if (hasFrameCallback) callbackId = video.requestVideoFrameCallback(onFrame)
      video.src = SRC
      video.load()
    },
    draw(progress: number) {
      wanted = Math.round(progress * (FILM_FRAMES - 1))
      if (stopped || document.hidden || priming || !Number.isFinite(video.duration) || video.duration <= 0) return
      // A newer target can replace a settled seek even if it never presented offscreen.
      if (video.seeking && !resuming) return
      confirmFrame()
      const sameFrame = seek?.frame === wanted
      if (sameFrame && !resuming && (!waiting || !retry)) return

      clearTimeout(retryTimer)
      if (retry && hasFrameCallback) {
        video.cancelVideoFrameCallback(callbackId)
        callbackId = video.requestVideoFrameCallback(onFrame)
      }
      retry = false
      const frameDuration = video.duration / FILM_FRAMES
      // Seeking within the same frame can skip a presentation. Visit a neighbor, then seek back to the target.
      const frame = sameFrame ? (wanted === 0 ? 1 : wanted - 1) : wanted
      const time = (frame + 0.5) * frameDuration
      seek = { frame, time, frameDuration, probe: sameFrame }
      waiting = true
      status.expect()
      retryTimer = setTimeout(() => {
        retry = true
        wake()
      }, PRESENTATION_GRACE)
      const needsSeek = resuming || Math.abs(video.currentTime - time) > 1e-4
      resuming = false
      if (needsSeek) {
        try {
          video.currentTime = time
        } catch {
          status.fail()
        }
      } else {
        confirmFrame()
      }
    },
    destroy() {
      stopped = true
      clearTimeout(retryTimer)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      video.removeEventListener("loadedmetadata", prime)
      video.removeEventListener("loadeddata", onData)
      video.removeEventListener("canplay", onData)
      video.removeEventListener("seeked", onData)
      video.removeEventListener("error", status.fail)
      if (hasFrameCallback) video.cancelVideoFrameCallback(callbackId)
      video.pause()
      video.removeAttribute("src")
      video.load()
    },
  }
}
