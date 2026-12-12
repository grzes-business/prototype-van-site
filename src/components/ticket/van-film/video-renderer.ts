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
  let drawn = -1
  let presentedTime = -Infinity
  let retry = false
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let pending: { time: number; frameTime: number; frameDuration: number; seeked: boolean } | null = null

  function confirmFrame() {
    if (!pending || !pending.seeked || video.seeking || video.readyState < video.HAVE_CURRENT_DATA) return

    const matches = hasFrameCallback
      ? Math.abs(presentedTime - pending.frameTime) < pending.frameDuration * 0.75
      : Math.abs(video.currentTime - pending.time) < pending.frameDuration * 0.5
    if (!matches) return

    pending = null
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

  function retryIfNeeded() {
    if (!pending) return
    clearTimeout(retryTimer)
    // A settled seek can miss one presentation. Try again without extending the watchdog deadline.
    retryTimer = setTimeout(() => {
      retry = true
      wake()
    }, PRESENTATION_GRACE)
  }

  function onSeeked() {
    if (pending) pending.seeked = true
    confirmFrame()
    retryIfNeeded()
    wake()
  }

  function onData() {
    confirmFrame()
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
  video.addEventListener("seeked", onSeeked)
  video.addEventListener("error", status.fail)

  return {
    load() {
      status.expect()
      if (hasFrameCallback) callbackId = video.requestVideoFrameCallback(onFrame)
      video.src = SRC
      video.load()
    },
    draw(progress: number) {
      // Let the seek settle and its frame reach the compositor before requesting another one.
      if (priming || video.seeking || !Number.isFinite(video.duration) || video.duration <= 0) return
      if (pending && (!pending.seeked || !retry)) return
      const frame = Math.round(progress * (FILM_FRAMES - 1))
      if (frame === drawn && !pending) return

      clearTimeout(retryTimer)
      if (retry && hasFrameCallback) {
        video.cancelVideoFrameCallback(callbackId)
        callbackId = video.requestVideoFrameCallback(onFrame)
      }
      retry = false
      const frameDuration = video.duration / FILM_FRAMES
      // An unchanged seek may not submit a new frame. Retry one frame away when the target is still the same.
      const seekFrame = frame === drawn && pending?.frameTime === frame * frameDuration
        ? (frame === 0 ? 1 : frame - 1)
        : frame
      drawn = frame
      const frameTime = seekFrame * frameDuration
      const time = frameTime + frameDuration / 2
      const needsSeek = Math.abs(video.currentTime - time) > 1e-4
      pending = { time, frameTime, frameDuration, seeked: !needsSeek }
      status.expect()
      if (needsSeek) {
        try {
          video.currentTime = time
        } catch {
          status.fail()
        }
      } else {
        confirmFrame()
        retryIfNeeded()
      }
    },
    destroy() {
      stopped = true
      clearTimeout(retryTimer)
      video.removeEventListener("loadedmetadata", prime)
      video.removeEventListener("loadeddata", onData)
      video.removeEventListener("canplay", onData)
      video.removeEventListener("seeked", onSeeked)
      video.removeEventListener("error", status.fail)
      if (hasFrameCallback) video.cancelVideoFrameCallback(callbackId)
      video.pause()
      video.removeAttribute("src")
      video.load()
    },
  }
}
