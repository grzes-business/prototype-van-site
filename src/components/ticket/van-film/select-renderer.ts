// Require Safari's full macOS UA shape. Compatibility tokens alone are also present in other browsers.
const MAC_SAFARI = /^Mozilla\/5\.0 \(Macintosh; Intel Mac OS X [\d_]+\) AppleWebKit\/[\d.]+ \(KHTML, like Gecko\) Version\/[\d.]+ Safari\/[\d.]+$/

export function selectFilmRenderer({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">, mobileLayout: boolean) {
  // iPadOS desktop mode can send the same UA as macOS Safari.
  if (mobileLayout || /\b(iPad|iPhone|iPod)\b/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1)) {
    return "mobile"
  }

  return MAC_SAFARI.test(userAgent) ? "safari" : "video"
}
