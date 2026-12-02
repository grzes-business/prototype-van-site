import { verifyInquiry } from "@/lib/verify-inquiry"

// A route handler rather than a Server Action: it keeps working behind a reverse proxy (no Origin/Host check)
// and on pages cached from an older deploy (no build-specific action id).
export async function POST(request: Request) {
  const values = await request.json().catch(() => null)
  return Response.json(await verifyInquiry(values), { headers: { "Cache-Control": "no-store" } })
}
