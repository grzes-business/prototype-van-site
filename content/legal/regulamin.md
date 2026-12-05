---
title: Regulamin
description: Zasady korzystania ze strony Wendrovan, wysyłania zapytań i wynajmu vana.
effective: "[data wejścia w życie]"
---

<!--
  JAK EDYTOWAĆ TEN PLIK
  Zwykły Markdown: ## nagłówek, 1. lista numerowana, - lista punktowana, **pogrubienie**, [link](/adres).
  Specjalne znaczniki (podmieniane przy budowaniu strony):
    {{company.name}} {{company.address}} {{company.nip}} {{company.regon}} {{company.email}} {{company.phone}}
        dane firmy, wpisane w src/lib/company.ts
    {{price.highSeason}} {{price.offSeason}} {{price.serviceFee}} {{price.deposit}} {{price.tentPerDay}} {{price.racksPerDay}}
        ceny z src/lib/pricing.ts (te same, co na stronie głównej)
    {{rules.minNights}} {{rules.gapDays}}
        zasady rezerwacji z src/lib/booking-rules.ts
    {{todo: treść}}
        żółte pole "do uzupełnienia" - zastąp je właściwym tekstem
  Literówka w znaczniku {{...}} zatrzyma budowanie strony z czytelnym błędem.
-->

## § 1. Postanowienia ogólne

1. Regulamin określa zasady korzystania ze strony internetowej Wendrovan, wysyłania przez nią zapytań o wynajem oraz podstawowe zasady wynajmu vana.
2. Właścicielem strony i wynajmującym jest {{company.name}}, {{company.address}}, NIP {{company.nip}}, e-mail {{company.email}}, tel. {{company.phone}} (dalej: „Wynajmujący”).
3. Najemcą jest osoba, która zawiera z Wynajmującym umowę najmu vana (dalej: „Najemca”). Szczegółowe warunki najmu określa pisemna umowa najmu. W razie rozbieżności umowa ma pierwszeństwo przed regulaminem.
4. Do korzystania ze strony wystarczy aktualna przeglądarka internetowa z włączoną obsługą JavaScript.

## § 2. Zapytanie i rezerwacja

1. Formularz na stronie służy do wysłania zapytania o wolny termin. Wysłanie zapytania nie jest rezerwacją ani zawarciem umowy i nie zobowiązuje żadnej ze stron.
2. Kalendarz na stronie pokazuje zajęte terminy orientacyjnie. O dostępności decyduje potwierdzenie Wynajmującego.
3. Wynajmujący odpowiada na zapytanie mailowo lub telefonicznie.
4. Rezerwacja staje się wiążąca po {{todo: np. podpisaniu umowy najmu i wpłacie zadatku/zaliczki w wysokości …}}.
5. Kwota pokazana w formularzu jest szacunkiem. Ostateczną cenę potwierdza Wynajmujący przed zawarciem umowy.

## § 3. Okres najmu, odbiór i zwrot

1. Minimalny okres najmu wynosi {{rules.minNights}} doby.
2. Van odbiera się i zwraca w Oleśnicy lub we Wrocławiu, w miejscu wskazanym przez Wynajmującego.
3. Godziny odbioru i zwrotu strony ustalają indywidualnie.
4. Między kolejnymi wynajmami pozostaje co najmniej {{rules.gapDays}} wolny dzień na przygotowanie vana.
5. Spóźniony zwrot: {{todo: zasady i opłaty za zwrot po ustalonej godzinie}}.

## § 4. Ceny, kaucja i płatności

1. Cena najmu za dobę wynosi {{price.highSeason}} od 1 maja do 30 września oraz {{price.offSeason}} w pozostałych miesiącach. Do każdego najmu doliczana jest jednorazowa opłata serwisowa {{price.serviceFee}}.
2. Dodatki płatne za dobę: przedsionek {{price.tentPerDay}}, bagażnik na rowery {{price.racksPerDay}}.
3. Najem nie ma limitu kilometrów.
4. Przy odbiorze Najemca wpłaca kaucję w wysokości {{price.deposit}}. Kaucja jest zwracana {{todo: w terminie … dni od zwrotu vana, w formie …}}, po potrąceniu ewentualnych należności opisanych w umowie.
5. Forma i termin płatności: {{todo: np. przelew / gotówka, termin zapłaty}}.
6. Ceny podane na stronie są cenami brutto {{todo: potwierdzić: brutto / zwolnienie z VAT}}.

## § 5. Zasady korzystania z vana

1. Van ma 4 miejsca do spania i może przewozić do 5 osób.
2. W vanie i w przedsionku obowiązuje całkowity zakaz palenia.
3. Można zabrać zwierzę. Najemca zaznacza to w zapytaniu i odpowiada za szkody wyrządzone przez zwierzę.
4. Wyjazdy za granicę są dozwolone. {{todo: ewentualne wyłączenia krajów, obowiązek zgłoszenia trasy}}
5. Wymagania wobec kierowcy: {{todo: minimalny wiek, staż prawa jazdy kat. B, dokumenty}}.
6. Van jest wyposażony m.in. w lodówkę, kuchenkę, przenośną toaletę, stolik i krzesła oraz podstawowy zestaw garnków i naczyń dla 4 osób. Pełną listę wyposażenia potwierdza protokół wydania.
7. Paliwo: {{todo: np. odbiór i zwrot z pełnym bakiem}}. Sprzątanie: {{todo: zasady zwrotu czystego vana i opróżnienia toalety}}.

## § 6. Ubezpieczenie i szkody

1. Van jest ubezpieczony w zakresie {{todo: OC / AC / NNW / assistance, udział własny}}.
2. Najemca odpowiada za szkody powstałe z jego winy w okresie najmu, na zasadach określonych w umowie najmu.
3. O każdej szkodzie, awarii lub wypadku Najemca niezwłocznie informuje Wynajmującego.

## § 7. Rezygnacja

1. Warunki rezygnacji z potwierdzonej rezerwacji: {{todo: terminy i kwoty zwrotu zadatku/zaliczki}}.
2. Najemcy będącemu konsumentem nie przysługuje prawo odstąpienia od umowy zawartej na odległość, ponieważ umowa dotyczy najmu pojazdu w oznaczonym terminie (art. 38 ust. 1 pkt 12 ustawy z dnia 30 maja 2014 r. o prawach konsumenta).

## § 8. Reklamacje

1. Reklamacje dotyczące strony lub najmu można składać mailowo na adres {{company.email}} lub pisemnie na adres {{company.address}}.
2. Wynajmujący odpowiada na reklamację w ciągu 14 dni od jej otrzymania.

## § 9. Dane osobowe

Zasady przetwarzania danych osobowych opisuje [polityka prywatności](/polityka-prywatnosci).

## § 10. Postanowienia końcowe

1. W sprawach nieuregulowanych stosuje się przepisy prawa polskiego, w szczególności Kodeksu cywilnego.
2. Regulamin nie wyłącza ani nie ogranicza praw konsumenta wynikających z bezwzględnie obowiązujących przepisów.
3. Wynajmujący może zmienić regulamin. Zmiana nie dotyczy rezerwacji potwierdzonych przed jej wejściem w życie.
