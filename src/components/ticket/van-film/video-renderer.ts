/**
 * Desktop: shows the film by seeking a <video>.
 *
 * One opaque H.264 MP4 for every browser, with the section's background colour (#0f1f10, `forest`) baked in. Chrome and
 * Firefox decode it in hardware and seek in ~5 ms; the transparent VP9 alpha WebM it replaced took ~9 ms and Safari's
 * HEVC alpha came out blocky. Encoded with a keyframe every 6 frames, which is what makes seeking cheap enough to
 * scrub; a normal web encode (a keyframe every few seconds) can't. If the section's background colour changes,
 * re-render the MP4 (public/van-video/van.webm is the transparent version, kept for that case).
 */

const SRC = "/van-video/van.mp4"

/** Frames in the film, at 30 fps. */
export const FILM_FRAMES = 955

/** `onReady` fires whenever the video can take another seek: call `draw` again with the current progress. */
export function createVideoRenderer(video: HTMLVideoElement, onReady: () => void) {
  let drawn = -1

  // iOS won't buffer a video that has never played; a muted play/pause primes it (blocked in Low Power Mode, harmlessly).
  // play() moves the playhead a little, so the frame is sought again afterwards
  function prime() {
    video.play().then(() => {
      video.pause()
      drawn = -1
      onReady()
    }, () => {})
  }

  video.addEventListener("loadedmetadata", prime)
  video.addEventListener("loadeddata", onReady)
  video.addEventListener("seeked", onReady)

  return {
    load() {
      video.src = SRC
      video.load()
    },
    draw(progress: number) {
      // don't queue a seek while the last one is still decoding; `seeked` asks for the newest position
      if (progress === drawn || video.readyState < 1 || video.seeking) return
      drawn = progress
      // seek to the middle of a whole frame
      const frame = Math.round(progress * (FILM_FRAMES - 1))
      const time = (frame + 0.5) / FILM_FRAMES * video.duration
      if (Math.abs(video.currentTime - time) > 1e-4) video.currentTime = time
    },
    destroy() {
      video.removeEventListener("loadedmetadata", prime)
      video.removeEventListener("loadeddata", onReady)
      video.removeEventListener("seeked", onReady)
    },
  }
}
