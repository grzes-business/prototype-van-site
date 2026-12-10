import "server-only"

import { readFileSync } from "node:fs"
import path from "node:path"

/** The legal documents, one Markdown file each in content/legal/. */
export type LegalSlug = "regulamin" | "polityka-prywatnosci"

export type LegalDoc = {
  title: string
  description: string
  /** Date the document takes effect, shown at the top of the page. */
  effective: string
  /** Markdown body, without the front matter and without comments. */
  body: string
}

const DIR = path.join(process.cwd(), "content", "legal")

/**
 * Reads content/legal/<slug>.md. The pages that call this are static, so the file is read once while
 * `next build` runs and its text ends up in the generated HTML; nothing is read from disk at runtime.
 * A missing file or a missing front-matter field fails the build instead of publishing a half-empty page.
 */
export function readLegalDoc(slug: LegalSlug): LegalDoc {
  const file = path.join(DIR, `${slug}.md`)
  const raw = readFileSync(file, "utf8").replace(/^﻿/, "").replace(/\r\n?/g, "\n")

  const match = raw.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!match) throw new Error(`${file}: the file must start with a --- front matter block (title, description, effective)`)

  const meta: Record<string, string> = {}
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([a-z]+):\s*(.*)$/)
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^(["'])(.*)\1$/, "$2")
  }
  for (const key of ["title", "description", "effective"]) {
    if (!meta[key]) throw new Error(`${file}: front matter is missing "${key}"`)
  }

  const body = raw.slice(match[0].length).replace(/<!--[\s\S]*?-->/g, "").trim()
  return { title: meta.title, description: meta.description, effective: meta.effective, body }
}
