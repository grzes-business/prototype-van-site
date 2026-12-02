import type { Inquiry } from "@/lib/inquiry-schema"
import { formatDay } from "@/lib/dates"
import type { VerifyResult } from "@/lib/verify-inquiry"

// Web3Forms' free plan only accepts submissions from the browser (server-side calls get a 403 and need a paid
// plan). So the server checks the request and hands back the access key, and the browser sends the email.
const ENDPOINT = "https://api.web3forms.com/submit"

const OFFLINE = "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie."

async function check(path: string, body: unknown): Promise<VerifyResult> {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    })
    const result = (await response.json().catch(() => null)) as VerifyResult | null
    if (result && typeof result.ok === "boolean") return result
    console.error(`${path} answered ${response.status} without a usable body`)
    return { ok: false, message: "Coś poszło nie tak po naszej stronie. Spróbuj ponownie za chwilę." }
  } catch (error) {
    console.error(`${path} failed`, error)
    return { ok: false, message: OFFLINE }
  }
}

/** Server-side check of a booking request against a fresh read of the calendar. */
export const checkInquiry = (values: unknown) => check("/api/inquiry", values)
export const checkContact = () => check("/api/contact", {})

async function submit(accessKey: string, payload: Record<string, unknown>, botcheck: boolean) {
  // The honeypot was ticked, so this is a bot: pretend it worked and send nothing.
  if (botcheck) return

  let response: Response
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: accessKey, from_name: "Wendrovan", ...payload }),
    })
  } catch (error) {
    console.error("Web3Forms request failed", error)
    throw new Error(OFFLINE)
  }
  const result = (await response.json().catch(() => null)) as { success?: boolean; message?: string } | null
  if (!response.ok || !result?.success) {
    console.error("Web3Forms rejected the submission", response.status, result)
    throw new Error(result?.message ? `Nie udało się wysłać: ${result.message}` : "Nie udało się wysłać wiadomości.")
  }
}

export function sendInquiryEmail(
  accessKey: string,
  inquiry: Inquiry,
  botcheck: boolean,
  ticket?: { extras?: string; estimate?: string }
) {
  return submit(accessKey, {
    subject: `Zapytanie o vana: ${inquiry.start} → ${inquiry.end} (${inquiry.name})`,
    replyto: inquiry.email,
    Odbior: formatDay(inquiry.start),
    Zwrot: formatDay(inquiry.end),
    Cel: inquiry.destination || "—",
    Dodatki: ticket?.extras || "—",
    Szacunek: ticket?.estimate || "—",
    Imie: inquiry.name,
    Email: inquiry.email,
    Telefon: inquiry.phone,
    Osoby: inquiry.people,
    Zwierzeta: inquiry.pets ? "Tak" : "Nie",
    Wiadomosc: inquiry.message || "—",
  }, botcheck)
}

export function sendContactEmail(
  accessKey: string,
  contact: { name: string; email: string; message: string },
  botcheck: boolean
) {
  return submit(accessKey, {
    subject: `Wiadomość ze strony od ${contact.name}`,
    replyto: contact.email,
    Imie: contact.name,
    Email: contact.email,
    Wiadomosc: contact.message,
  }, botcheck)
}
