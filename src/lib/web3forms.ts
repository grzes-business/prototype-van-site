import type { Inquiry } from "@/lib/inquiry-schema"
import { formatDay } from "@/lib/dates"
import { verifyContact, verifyInquiry, type VerifyResult } from "@/app/actions"

// Web3Forms' free plan only accepts submissions from the browser (server-side calls get a 403 and need a paid
// plan). So a Server Action checks the request and hands back the access key, and the browser sends the email.
const ENDPOINT = "https://api.web3forms.com/submit"

const OFFLINE = "Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie."

/**
 * Runs a server check and turns a thrown action (network down, a page cached from an older deploy,
 * a proxy rejecting the Origin) into a message instead of a silent failure.
 */
async function check(action: () => Promise<VerifyResult>): Promise<VerifyResult> {
  try {
    return await action()
  } catch (error) {
    console.error("Server check failed", error)
    return { ok: false, message: OFFLINE }
  }
}

/** Server-side check of a booking request against a fresh read of the calendar; returns the Web3Forms key. */
export const checkInquiry = (values: unknown) => check(() => verifyInquiry(values))
export const checkContact = () => check(() => verifyContact())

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
