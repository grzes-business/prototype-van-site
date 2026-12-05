import Link from "next/link"
import type { ReactNode } from "react"

export function LegalPage({ title, effective, children }: { title: string; effective: string; children: ReactNode }) {
  return (
    <main className="min-h-svh bg-forest px-(--gutter) py-6 text-paper">
      <nav aria-label="Główna" className="flex items-center justify-between py-2">
        <Link href="/" className="display text-[28px] leading-none">Wendrovan</Link>
        <Link href="/#terminy" className="text-[18px] font-semibold text-lime">Terminy</Link>
      </nav>
      <article className="legal mx-auto mt-8 max-w-[46rem] bg-paper p-10 text-ink max-md:p-5">
        <h1 className="display m-0 text-[clamp(44px,8vw,80px)] leading-[.95]">{title}</h1>
        <p className="mt-3 text-[16px]">Obowiązuje od: {effective}</p>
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
