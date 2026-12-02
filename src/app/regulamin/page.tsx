import type { Metadata } from "next"
import Link from "next/link"

import { Company, LegalPage, Todo } from "@/components/legal/legal-page"
import { BOOKING_RULES } from "@/lib/booking-rules"
import { PRICES, zl } from "@/lib/pricing"

export const metadata: Metadata = {
  title: "Regulamin | Wendrovan",
  description: "Zasady korzystania ze strony Wendrovan, wysyłania zapytań i wynajmu vana.",
}

export default function Terms() {
  return (
    <LegalPage title="Regulamin">
      <h2>§ 1. Postanowienia ogólne</h2>
      <ol>
        <li>
          Regulamin określa zasady korzystania ze strony internetowej Wendrovan, wysyłania przez nią zapytań o wynajem
          oraz podstawowe zasady wynajmu vana.
        </li>
        <li>
          Właścicielem strony i wynajmującym jest <Company field="name" />, <Company field="address" />, NIP{" "}
          <Company field="nip" />, e-mail <Company field="email" />, tel. <Company field="phone" /> (dalej:
          „Wynajmujący”).
        </li>
        <li>
          Najemcą jest osoba, która zawiera z Wynajmującym umowę najmu vana (dalej: „Najemca”). Szczegółowe warunki najmu
          określa pisemna umowa najmu. W razie rozbieżności umowa ma pierwszeństwo przed regulaminem.
        </li>
        <li>Do korzystania ze strony wystarczy aktualna przeglądarka internetowa z włączoną obsługą JavaScript.</li>
      </ol>

      <h2>§ 2. Zapytanie i rezerwacja</h2>
      <ol>
        <li>
          Formularz na stronie służy do wysłania zapytania o wolny termin. Wysłanie zapytania nie jest rezerwacją ani
          zawarciem umowy i nie zobowiązuje żadnej ze stron.
        </li>
        <li>
          Kalendarz na stronie pokazuje zajęte terminy orientacyjnie. O dostępności decyduje potwierdzenie Wynajmującego.
        </li>
        <li>Wynajmujący odpowiada na zapytanie mailowo lub telefonicznie.</li>
        <li>
          Rezerwacja staje się wiążąca po <Todo>np. podpisaniu umowy najmu i wpłacie zadatku/zaliczki w wysokości …</Todo>.
        </li>
        <li>
          Kwota pokazana w formularzu jest szacunkiem. Ostateczną cenę potwierdza Wynajmujący przed zawarciem umowy.
        </li>
      </ol>

      <h2>§ 3. Okres najmu, odbiór i zwrot</h2>
      <ol>
        <li>Minimalny okres najmu wynosi {BOOKING_RULES.minNights} doby.</li>
        <li>Van odbiera się i zwraca w Oleśnicy lub we Wrocławiu, w miejscu wskazanym przez Wynajmującego.</li>
        <li>Godziny odbioru i zwrotu strony ustalają indywidualnie.</li>
        <li>
          Między kolejnymi wynajmami pozostaje co najmniej {BOOKING_RULES.gapDays} wolny dzień na przygotowanie vana.
        </li>
        <li>
          Spóźniony zwrot: <Todo>zasady i opłaty za zwrot po ustalonej godzinie</Todo>.
        </li>
      </ol>

      <h2>§ 4. Ceny, kaucja i płatności</h2>
      <ol>
        <li>
          Cena najmu za dobę wynosi {zl(PRICES.highSeason)} od 1 maja do 30 września oraz {zl(PRICES.offSeason)} w
          pozostałych miesiącach. Do każdego najmu doliczana jest jednorazowa opłata serwisowa {zl(PRICES.serviceFee)}.
        </li>
        <li>
          Dodatki płatne za dobę: przedsionek {zl(PRICES.tentPerDay)}, bagażnik na rowery {zl(PRICES.racksPerDay)}.
        </li>
        <li>Najem nie ma limitu kilometrów.</li>
        <li>
          Przy odbiorze Najemca wpłaca kaucję w wysokości {zl(PRICES.deposit)}. Kaucja jest zwracana{" "}
          <Todo>w terminie … dni od zwrotu vana, w formie …</Todo>, po potrąceniu ewentualnych należności opisanych w
          umowie.
        </li>
        <li>
          Forma i termin płatności: <Todo>np. przelew / gotówka, termin zapłaty</Todo>.
        </li>
        <li>Ceny podane na stronie są cenami brutto <Todo>potwierdzić: brutto / zwolnienie z VAT</Todo>.</li>
      </ol>

      <h2>§ 5. Zasady korzystania z vana</h2>
      <ol>
        <li>Van ma 4 miejsca do spania i może przewozić do 5 osób.</li>
        <li>W vanie i w przedsionku obowiązuje całkowity zakaz palenia.</li>
        <li>Można zabrać zwierzę. Najemca zaznacza to w zapytaniu i odpowiada za szkody wyrządzone przez zwierzę.</li>
        <li>
          Wyjazdy za granicę są dozwolone. <Todo>ewentualne wyłączenia krajów, obowiązek zgłoszenia trasy</Todo>
        </li>
        <li>
          Wymagania wobec kierowcy: <Todo>minimalny wiek, staż prawa jazdy kat. B, dokumenty</Todo>.
        </li>
        <li>
          Van jest wyposażony m.in. w lodówkę, kuchenkę, przenośną toaletę, stolik i krzesła oraz podstawowy zestaw
          garnków i naczyń dla 4 osób. Pełną listę wyposażenia potwierdza protokół wydania.
        </li>
        <li>
          Paliwo: <Todo>np. odbiór i zwrot z pełnym bakiem</Todo>. Sprzątanie: <Todo>zasady zwrotu czystego vana i
          opróżnienia toalety</Todo>.
        </li>
      </ol>

      <h2>§ 6. Ubezpieczenie i szkody</h2>
      <ol>
        <li>
          Van jest ubezpieczony w zakresie <Todo>OC / AC / NNW / assistance, udział własny</Todo>.
        </li>
        <li>
          Najemca odpowiada za szkody powstałe z jego winy w okresie najmu, na zasadach określonych w umowie najmu.
        </li>
        <li>O każdej szkodzie, awarii lub wypadku Najemca niezwłocznie informuje Wynajmującego.</li>
      </ol>

      <h2>§ 7. Rezygnacja</h2>
      <ol>
        <li>
          Warunki rezygnacji z potwierdzonej rezerwacji: <Todo>terminy i kwoty zwrotu zadatku/zaliczki</Todo>.
        </li>
        <li>
          Najemcy będącemu konsumentem nie przysługuje prawo odstąpienia od umowy zawartej na odległość, ponieważ umowa
          dotyczy najmu pojazdu w oznaczonym terminie (art. 38 ust. 1 pkt 12 ustawy z dnia 30 maja 2014 r. o prawach
          konsumenta).
        </li>
      </ol>

      <h2>§ 8. Reklamacje</h2>
      <ol>
        <li>
          Reklamacje dotyczące strony lub najmu można składać mailowo na adres <Company field="email" /> lub pisemnie na
          adres <Company field="address" />.
        </li>
        <li>Wynajmujący odpowiada na reklamację w ciągu 14 dni od jej otrzymania.</li>
      </ol>

      <h2>§ 9. Dane osobowe</h2>
      <p>
        Zasady przetwarzania danych osobowych opisuje <Link href="/polityka-prywatnosci">polityka prywatności</Link>.
      </p>

      <h2>§ 10. Postanowienia końcowe</h2>
      <ol>
        <li>W sprawach nieuregulowanych stosuje się przepisy prawa polskiego, w szczególności Kodeksu cywilnego.</li>
        <li>Regulamin nie wyłącza ani nie ogranicza praw konsumenta wynikających z bezwzględnie obowiązujących przepisów.</li>
        <li>
          Wynajmujący może zmienić regulamin. Zmiana nie dotyczy rezerwacji potwierdzonych przed jej wejściem w życie.
        </li>
      </ol>
    </LegalPage>
  )
}
