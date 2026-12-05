import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"
import ReactMarkdown from "react-markdown"

import { COMPANY } from "@/lib/company"
import { BOOKING_RULES } from "@/lib/booking-rules"
import type { LegalDoc } from "@/lib/legal-content"
import { PRICES, zl } from "@/lib/pricing"

/** Where a missing company field is named in the placeholder. */
const FIELD_LABELS: Record<keyof typeof COMPANY, string> = {
  name: "nazwa firmy",
  address: "adres firmy",
  nip: "NIP",
  regon: "REGON",
  email: "adres e-mail",
  phone: "numer telefonu",
}

type Piece = { text: string; todo?: boolean }

/** Resolves the inside of one {{...}} marker. Throws on an unknown one, so a typo fails the build. */
function resolve(marker: string): Piece {
  const key = marker.trim()
  if (key === "todo") return { text: "do uzupełnienia", todo: true }
  if (key.startsWith("todo:")) return { text: key.slice(5).trim(), todo: true }

  const [group, field] = key.split(".")
  if (group === "company" && field in COMPANY) {
    const value = COMPANY[field as keyof typeof COMPANY]
    return value ? { text: value } : { text: FIELD_LABELS[field as keyof typeof COMPANY], todo: true }
  }
  if (group === "price" && field in PRICES) return { text: zl(PRICES[field as keyof typeof PRICES]) }
  if (group === "rules" && (field === "minNights" || field === "gapDays")) return { text: String(BOOKING_RULES[field]) }

  throw new Error(`Unknown marker {{${marker}}} in a legal document`)
}

type MdNode = {
  type: string
  value?: string
  children?: MdNode[]
  data?: { hName?: string; hProperties?: Record<string, string> }
}

/** remark plugin: turns {{...}} in text into the value, or into a highlighted <mark> for a todo / empty field. */
function remarkMarkers() {
  const walk = (node: MdNode) => {
    if (!node.children) return
    node.children = node.children.flatMap((child): MdNode[] => {
      if (child.type !== "text") {
        walk(child)
        return [child]
      }
      const out: MdNode[] = []
      let last = 0
      const text = child.value ?? ""
      for (const m of text.matchAll(/\{\{([^{}]*)\}\}/g)) {
        if (m.index > last) out.push({ type: "text", value: text.slice(last, m.index) })
        const piece = resolve(m[1])
        out.push(
          piece.todo
            ? {
                type: "emphasis",
                data: { hName: "mark", hProperties: { className: "bg-lime/70 px-1 text-ink not-italic" } },
                children: [{ type: "text", value: `[${piece.text}]` }],
              }
            : { type: "text", value: piece.text },
        )
        last = m.index + m[0].length
      }
      if (!out.length) return [child]
      if (last < text.length) out.push({ type: "text", value: text.slice(last) })
      return out
    })
  }
  return (tree: MdNode) => walk(tree)
}

/** Internal links go through next/link; everything else is a plain anchor. */
function Anchor({ href, children }: ComponentProps<"a"> & { children?: ReactNode }) {
  if (href?.startsWith("/")) return <Link href={href}>{children}</Link>
  return (
    <a href={href} rel="noopener noreferrer">
      {children}
    </a>
  )
}

export function LegalDocument({ doc }: { doc: LegalDoc }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkMarkers]} components={{ a: Anchor }}>
      {doc.body}
    </ReactMarkdown>
  )
}
