import Link from "next/link"
import type { ReactNode } from "react"

import { COMPANY, LEGAL_EFFECTIVE } from "@/lib/company"

/** A missing value, highlighted so it can't slip through to production unnoticed. */
export function Todo({ children = "do uzupełnienia" }: { children?: ReactNode }) {
  return <mark className="bg-lime/70 px-1 text-ink">[{children}]</mark>
}

/** A company field, or a placeholder while it's empty. */
export function Company({ field }: { field: keyof typeof COMPANY }) {
  return COMPANY[field] ? <>{COMPANY[field]}</> : <Todo>{FIELD_LABELS[field]}</Todo>
}

const FIELD_LABELS: Record<keyof typeof COMPANY, string> = {
  name: "nazwa firmy",
  address: "adres firmy",
  nip: "NIP",
  regon: "REGON",
  email: "adres e-mail",
  phone: "numer telefonu",
}

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-svh bg-forest px-(--gutter) py-6 text-paper">
      <nav aria-label="Główna" className="flex items-center justify-between py-2">
        <Link href="/" className="display text-[28px] leading-none">Wendrovan</Link>
        <Link href="/#terminy" className="text-[18px] font-semibold text-lime">Terminy</Link>
      </nav>
      <article className="legal mx-auto mt-8 max-w-[46rem] bg-paper p-10 text-ink max-md:p-5">
        <h1 className="display m-0 text-[clamp(44px,8vw,80px)] leading-[.95]">{title}</h1>
        <p className="mt-3 text-[16px]">Obowiązuje od: {LEGAL_EFFECTIVE}</p>
        {children}
      </article>
      <p className="mx-auto mt-6 max-w-[46rem] text-[16px]">
        <Link href="/regulamin" className="underline underline-offset-4">Regulamin</Link>
        {" · "}
        <Link href="/polityka-prywatnosci" className="underline underline-offset-4">Polityka prywatności</Link>
        {" · "}
        <Link href="/" className="underline underline-offset-4">Strona główna</Link>
      </p>
    </main>
  )
}
