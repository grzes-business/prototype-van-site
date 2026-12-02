import "server-only"

import { getAvailability } from "@/lib/availability"
import { inquirySchema } from "@/lib/inquiry-schema"

export type VerifyResult =
  | { ok: true; accessKey: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string> }

/**
 * The Web3Forms access key, read at request time so it can be set or changed on the server without a rebuild.
 * NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY is still accepted so existing deployments keep working.
 */
export function web3formsAccessKey(): string | undefined {
  return process.env.WEB3FORMS_ACCESS_KEY || process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY || undefined
}

const NOT_CONFIGURED: VerifyResult = {
  ok: false,
  message: "Wysyłka formularza nie jest jeszcze skonfigurowana. Zadzwoń lub napisz do nas bezpośrednio.",
}

/**
 * Re-validates a request against a fresh read of the calendar, so dates booked
 * since the page loaded are rejected. The browser only sends the email after this.
 */
export async function verifyInquiry(values: unknown): Promise<VerifyResult> {
  const accessKey = web3formsAccessKey()
  if (!accessKey) {
    console.error("Inquiry rejected: WEB3FORMS_ACCESS_KEY is not set")
    return NOT_CONFIGURED
  }

  let booked
  try {
    booked = (await getAvailability({ fresh: true })).booked
  } catch (error) {
    console.error("Could not read the availability calendar", error)
    return { ok: false, message: "Nie udało się sprawdzić kalendarza. Spróbuj ponownie za chwilę." }
  }

  const result = inquirySchema(booked).safeParse(values)
  if (result.success) return { ok: true, accessKey }

  const fieldErrors: Record<string, string> = {}
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "form")
    fieldErrors[field] ??= issue.message
  }
  return { ok: false, message: "Sprawdź zaznaczone pola.", fieldErrors }
}

/** The contact form has no dates to check; it only needs the key. */
export function verifyContact(): VerifyResult {
  const accessKey = web3formsAccessKey()
  if (!accessKey) {
    console.error("Contact message rejected: WEB3FORMS_ACCESS_KEY is not set")
    return NOT_CONFIGURED
  }
  return { ok: true, accessKey }
}
