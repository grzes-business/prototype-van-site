import { verifyContact } from "@/lib/verify-inquiry"

export async function POST() {
  return Response.json(verifyContact(), { headers: { "Cache-Control": "no-store" } })
}
