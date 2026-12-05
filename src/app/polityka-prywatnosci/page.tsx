import type { Metadata } from "next"

import { LegalDocument } from "@/components/legal/legal-document"
import { LegalPage } from "@/components/legal/legal-page"
import { readLegalDoc } from "@/lib/legal-content"

// The text lives in content/legal/polityka-prywatnosci.md.
const doc = readLegalDoc("polityka-prywatnosci")

export const metadata: Metadata = {
  title: `${doc.title} | Wendrovan`,
  description: doc.description,
}

export default function Privacy() {
  return (
    <LegalPage title={doc.title} effective={doc.effective}>
      <LegalDocument doc={doc} />
    </LegalPage>
  )
}
