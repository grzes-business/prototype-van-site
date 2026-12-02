import type { Metadata } from "next"

import { Company, LegalPage, Todo } from "@/components/legal/legal-page"

export const metadata: Metadata = {
  title: "Polityka prywatności | Wendrowan",
  description: "Jak Wendrowan przetwarza dane osobowe z formularzy zapytania i kontaktu.",
}

export default function Privacy() {
  return (
    <LegalPage title="Polityka prywatności">
      <h2>1. Administrator danych</h2>
      <p>
        Administratorem Twoich danych osobowych jest <Company field="name" />, <Company field="address" />, NIP{" "}
        <Company field="nip" /> (dalej: „my”). W sprawach danych osobowych napisz na <Company field="email" /> lub
        zadzwoń: <Company field="phone" />.
      </p>

      <h2>2. Jakie dane zbieramy</h2>
      <ul>
        <li>
          <strong>Formularz zapytania o termin:</strong> imię i nazwisko, adres e-mail, numer telefonu, wybrany termin,
          liczba osób, informacja o zwierzęciu, cel podróży, wybrane dodatki i treść wiadomości.
        </li>
        <li>
          <strong>Formularz kontaktowy:</strong> imię, adres e-mail i treść wiadomości.
        </li>
        <li>
          <strong>Zawarcie umowy najmu:</strong> dane potrzebne do umowy i wydania vana, np. dane z dokumentu
          tożsamości i prawa jazdy, adres, dane do rozliczenia kaucji. Ich zakres określa umowa.
        </li>
        <li>
          <strong>Korzystanie ze strony:</strong> serwer, na którym działa strona, zapisuje w logach techniczne dane
          połączenia (adres IP, data i godzina, rodzaj przeglądarki).
        </li>
      </ul>

      <h2>3. Cele i podstawy prawne</h2>
      <ul>
        <li>
          Odpowiedź na zapytanie i przygotowanie umowy najmu: działania na Twoje żądanie przed zawarciem umowy (art. 6
          ust. 1 lit. b RODO).
        </li>
        <li>Wykonanie umowy najmu: art. 6 ust. 1 lit. b RODO.</li>
        <li>Odpowiedź na wiadomość z formularza kontaktowego: nasz prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO).</li>
        <li>Obowiązki księgowe i podatkowe: obowiązek prawny (art. 6 ust. 1 lit. c RODO).</li>
        <li>
          Ustalenie, dochodzenie lub obrona roszczeń oraz bezpieczeństwo strony: nasz prawnie uzasadniony interes (art.
          6 ust. 1 lit. f RODO).
        </li>
      </ul>

      <h2>4. Komu przekazujemy dane</h2>
      <p>Dane przekazujemy tylko podmiotom, które pomagają nam prowadzić wynajem:</p>
      <ul>
        <li>Web3Forms, który przesyła treść formularzy na naszą skrzynkę e-mail;</li>
        <li>
          dostawca poczty e-mail: <Todo>np. Google (Gmail)</Todo>;
        </li>
        <li>
          dostawca hostingu strony: <Todo>nazwa dostawcy serwera</Todo>;
        </li>
        <li>Google Ireland Ltd., jeśli zapisujemy rezerwację w kalendarzu terminów;</li>
        <li>biuro rachunkowe, ubezpieczyciel vana oraz organy publiczne, gdy wymaga tego prawo.</li>
      </ul>
      <p>
        Niektórzy z tych dostawców mogą przetwarzać dane poza Europejskim Obszarem Gospodarczym. Odbywa się to wtedy na
        podstawie decyzji Komisji Europejskiej stwierdzającej odpowiedni poziom ochrony lub standardowych klauzul
        umownych. <Todo>sprawdzić u dostawców i uzupełnić</Todo>
      </p>

      <h2>5. Jak długo przechowujemy dane</h2>
      <ul>
        <li>
          Zapytania i wiadomości, po których nie zawarto umowy: do <Todo>12 miesięcy</Todo> od ostatniego kontaktu.
        </li>
        <li>
          Dane z umowy najmu: do czasu przedawnienia roszczeń z umowy, a dokumenty księgowe przez 5 lat od końca roku, w
          którym powstał obowiązek podatkowy.
        </li>
        <li>
          Logi serwera: <Todo>okres przechowywania u dostawcy hostingu</Todo>.
        </li>
      </ul>

      <h2>6. Twoje prawa</h2>
      <p>
        Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia, ograniczenia przetwarzania i przeniesienia, a
        także prawo sprzeciwu wobec przetwarzania opartego na naszym prawnie uzasadnionym interesie. Aby z nich
        skorzystać, napisz na <Company field="email" />.
      </p>
      <p>
        Możesz też złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, uodo.gov.pl).
      </p>

      <h2>7. Czy musisz podać dane</h2>
      <p>
        Podanie danych jest dobrowolne, ale bez danych kontaktowych nie odpowiemy na zapytanie, a bez danych wymaganych
        w umowie nie wynajmiemy vana.
      </p>

      <h2>8. Profilowanie</h2>
      <p>Nie podejmujemy decyzji w sposób zautomatyzowany i nie profilujemy użytkowników.</p>

      <h2>9. Pliki cookie i analityka</h2>
      <p>
        Strona nie używa plików cookie, narzędzi analitycznych ani reklamowych. Czcionki i zdjęcia są serwowane z naszego
        serwera. Jeśli to się zmieni, zaktualizujemy tę politykę i w razie potrzeby poprosimy o zgodę.
      </p>

      <h2>10. Zmiany polityki</h2>
      <p>O zmianach informujemy, publikując nową wersję na tej stronie, z datą wejścia w życie.</p>
    </LegalPage>
  )
}
