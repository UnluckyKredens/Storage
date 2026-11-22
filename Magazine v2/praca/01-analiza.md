# Rozdział 1. Analiza problemu i stan wiedzy

## 1.1. Zarządzanie zapasami w sieci oddziałów

### 1.1.1. Podstawowe pojęcia

**Magazyn** jest jednostką organizacyjną przeznaczoną do przechowywania zapasów. W systemach informatycznych magazyn dzieli się zwykle na **lokalizacje** (regały, strefy, miejsca składowania), co pozwala wskazać pracownikowi, gdzie fizycznie znajduje się towar. W prezentowanym systemie przyjęto trzy typowe lokalizacje robocze: strefę przyjęć (`REC-01`), regały składowania (`A-01`) i strefę kompletacji (`PICK-01`).

**Stan magazynowy** to ilość określonego towaru w określonej lokalizacji. Poza ilością całkowitą (*Quantity*) należy rozróżnić **ilość zarezerwowaną** (*ReservedQuantity*), czyli towar obiecany, lecz jeszcze fizycznie niewydany, oraz **ilość dostępną** (*AvailableQuantity*), będącą różnicą obu wartości. Rozróżnienie to jest kluczowe: system sprzedający wyłącznie na podstawie ilości całkowitej dopuszcza nadsprzedaż, gdy dwa zamówienia sięgają po ten sam, już obiecany towar.

**Rezerwacja** jest mechanizmem czasowego zablokowania ilości towaru pod konkretny proces (wysyłkę, zamówienie klienta). Rezerwacja zmniejsza ilość dostępną, ale nie zmienia ilości całkowitej. Dopiero fizyczne wydanie towaru zdejmuje jednocześnie ilość całkowitą i zarezerwowaną.

**Dokument magazynowy** jest formalnym śladem zdarzenia gospodarczego zmieniającego stan. W polskiej praktyce stosuje się m.in. następujące rodzaje dokumentów [7]:

| Skrót | Nazwa | Znaczenie |
|---|---|---|
| PW | przyjęcie wewnętrzne | zwiększenie stanu poza zakupem (np. produkcja, nadwyżka) |
| RW | rozchód wewnętrzny | zmniejszenie stanu na potrzeby własne |
| MM | przesunięcie międzymagazynowe | przeniesienie towaru między lokalizacjami lub magazynami |
| WZ | wydanie zewnętrzne | wydanie towaru odbiorcy poza firmę |
| PZ | przyjęcie zewnętrzne | przyjęcie towaru od dostawcy |

**Inwentaryzacja** polega na porównaniu stanu ewidencyjnego z faktycznym i wprowadzeniu korekty, jeśli występują różnice. W systemie jest ona odwzorowana jako dokument ustawiający ilość docelową.

### 1.1.2. Problemy specyficzne dla wielu oddziałów

Sieć oddziałów wprowadza problemy nieobecne w pojedynczym magazynie:

1. **Widoczność.** Kierownik oddziału potrzebuje obrazu własnego magazynu, a zarząd obrazu całej sieci. Ta sama baza danych musi więc obsługiwać różne zakresy widoczności.
2. **Przepływ towaru między oddziałami.** Przesunięcie towaru z oddziału A do B nie jest zdarzeniem natychmiastowym: towar jest przez pewien czas „w drodze" i nie należy już do A, a jeszcze nie do B. Wymaga to procesu wieloetapowego (zatwierdzenie, spakowanie, wysyłka, odbiór) z kontrolą po obu stronach.
3. **Wybór źródła zaspokojenia popytu.** Gdy oddział B potrzebuje towaru, system powinien wskazać oddział, który może go dostarczyć, tak aby nie osłabić jego własnych możliwości sprzedaży.
4. **Spójność przy równoległej pracy.** Wielu pracowników, w wielu oddziałach, jednocześnie rezerwuje i wydaje te same pozycje. Bez odpowiednich mechanizmów pojawiają się klasyczne anomalie: utracona aktualizacja i odczyt niezatwierdzonych danych [8].
5. **Odpowiedzialność i audyt.** W sieci istotne jest ustalenie, kto, kiedy i w jakim oddziale wykonał daną operację.

## 1.2. Przegląd istniejących rozwiązań

Rynek oferuje szerokie spektrum rozwiązań. Można je ująć w trzech grupach.

**Moduły magazynowe systemów ERP** (np. SAP Extended Warehouse Management, Microsoft Dynamics 365 Supply Chain Management) zapewniają pełny zakres funkcjonalny, w tym integrację z księgowością i planowaniem produkcji [1]. Koszty licencji i wdrożenia oraz złożoność konfiguracji czynią je nieodpowiednimi do celów dydaktycznych.

**Wyspecjalizowane systemy WMS** koncentrują się na procesach operacyjnych: strategiach składowania, kompletacji falowej, optymalizacji tras, obsłudze skanerów [2]. Również są to rozwiązania zamknięte, a ich wewnętrzne mechanizmy nie są dostępne do analizy.

**Rozwiązania otwarte i małe systemy handlowo-magazynowe** (np. moduły magazynowe Odoo lub ERPNext) są dostępne do badania, lecz ich ogólność i rozmiar utrudniają prześledzenie pojedynczego mechanizmu, takiego jak rezerwacja pod obciążeniem.

Uzasadnia to zbudowanie własnej, uproszczonej symulacji. Jej zaletą jest przejrzystość: całość logiki mieści się w jednym repozytorium, a każdy mechanizm można opisać, uruchomić i przetestować. Ceną jest ograniczony zakres funkcjonalny, omówiony w punkcie 1.4.

Tabela 1.1 zestawia właściwości omawianych grup rozwiązań z założeniami niniejszej pracy.

| Cecha | ERP | WMS | Rozwiązania otwarte | System z pracy |
|---|---|---|---|---|
| Zakres funkcjonalny | bardzo szeroki | szeroki (magazyn) | szeroki | wybrane procesy |
| Koszt wdrożenia | wysoki | wysoki | niski do średniego | minimalny |
| Przejrzystość mechanizmów | niska | niska | średnia | wysoka |
| Możliwość modyfikacji | ograniczona | ograniczona | duża | pełna |
| Przydatność dydaktyczna | niska | niska | średnia | wysoka |

*Tabela 1.1. Porównanie grup rozwiązań. Opracowanie własne.*

## 1.3. Wymagania

### 1.3.1. Użytkownicy i role

Zidentyfikowano następujące grupy użytkowników:

- **Administrator** zarządza całym systemem: magazynami, użytkownikami, rolami, słownikami i widzi dane wszystkich oddziałów. Nie jest przypisany do żadnego magazynu, aktywny magazyn wybiera selektorem w panelu.
- **Kierownik oddziału** zarządza katalogiem produktów, księguje dokumenty magazynowe, akceptuje wysyłki i zamówienia oraz widzi statystyki swojego oddziału.
- **Pracownik magazynu** przegląda stany, tworzy wysyłki i zamówienia, nie księguje dokumentów ani nie akceptuje operacji.
- **Klient sklepu** (użytkownik anonimowy) składa zamówienie w sklepie internetowym i śledzi jego status za pomocą tokenu.

Kierownik i pracownik są przypisani do jednego magazynu i widzą wyłącznie jego dane. Jest to wymaganie centralne dla bezpieczeństwa: ograniczenie zakresu danych musi być egzekwowane po stronie serwera, a nie tylko w interfejsie.

### 1.3.2. Wymagania funkcjonalne

Wymagania funkcjonalne zebrano w tabeli 1.2.

| Nr | Wymaganie |
|---|---|
| WF1 | System umożliwia uwierzytelnienie loginem lub adresem e-mail oraz wylogowanie. |
| WF2 | Administrator zarządza użytkownikami, rolami i przypisaniem uprawnień do ról. Zmiana uprawnień działa natychmiast. |
| WF3 | System utrzymuje katalog produktów (SKU, kod EAN, ceny, progi minimum i optimum), kategorie i jednostki miary. |
| WF4 | System utrzymuje magazyny, lokalizacje oraz kontrahentów (dostawców i odbiorców). |
| WF5 | System prowadzi stany magazynowe z rozróżnieniem ilości całkowitej, zarezerwowanej i dostępnej. |
| WF6 | System umożliwia księgowanie dokumentów PW, RW, MM, korekt i inwentaryzacji z numeracją dokumentów. |
| WF7 | Każda zmiana stanu jest zapisywana w księdze ruchów z dokumentem źródłowym. |
| WF8 | System obsługuje wysyłki między magazynami w procesie: utworzenie, zatwierdzenie, spakowanie, wysłanie, odbiór; z możliwością anulowania do chwili wysłania. |
| WF9 | System umożliwia złożenie prośby o wysyłkę i samodzielnie wybiera magazyn źródłowy. |
| WF10 | System obsługuje zamówienia do dostawców: utworzenie, zatwierdzenie z danymi faktury, przyjęcie na stan. |
| WF11 | System udostępnia sklep internetowy, a zamówienia klientów są realizowane przez magazyny: przyjęcie, kompletacja, wysyłka. |
| WF12 | Klient może śledzić i anulować zamówienie przy pomocy tokenu. |
| WF13 | System prezentuje panel kierownika: alerty stanów, przepływ towaru, sprzedaż produktów. |
| WF14 | System prowadzi dziennik audytu kluczowych operacji. |
| WF15 | System umożliwia wydruk dokumentów (WZ, naklejki) z kodami QR i kreskowymi. |

*Tabela 1.2. Wymagania funkcjonalne. Opracowanie własne.*

### 1.3.3. Wymagania niefunkcjonalne

| Nr | Wymaganie |
|---|---|
| WN1 | **Spójność.** Stan magazynowy nie może przyjąć wartości ujemnej, a ilość zarezerwowana nie może przekroczyć całkowitej, także przy równoległych operacjach. |
| WN2 | **Bezpieczeństwo.** Dostęp do danych wymaga uwierzytelnienia i uprawnień; dane oddziału są niedostępne dla użytkowników innych oddziałów; hasła są przechowywane w postaci skrótów. |
| WN3 | **Audytowalność.** Operacje są odtwarzalne: wiadomo, kto, kiedy i co zmienił. |
| WN4 | **Odporność.** Chwilowa niedostępność bazy historii nie może blokować operacji magazynowych ani powodować utraty zdarzeń. |
| WN5 | **Ochrona przed nadużyciem.** Publiczne punkty końcowe są chronione limitami zapytań, a składanie zamówień jest idempotentne. |
| WN6 | **Użyteczność.** Interfejs w języku polskim, działający w nowoczesnych przeglądarkach, z walidacją formularzy i czytelnymi komunikatami błędów. |
| WN7 | **Utrzymywalność.** Architektura warstwowa z jednokierunkowymi zależnościami, możliwa do zweryfikowania narzędziami statycznej analizy. |
| WN8 | **Przenośność wdrożenia.** Konfiguracja (łańcuchy połączeń, sekrety) poza kodem źródłowym. |

*Tabela 1.3. Wymagania niefunkcjonalne. Opracowanie własne.*

## 1.4. Ograniczenia i założenia upraszczające

Ponieważ system jest symulacją, przyjęto następujące uproszczenia:

1. Brak płatności. Zamówienie w sklepie nie wymaga zapłaty; system koncentruje się na logistyce, nie na rozliczeniach.
2. Brak integracji z przewoźnikami. Informacja o przewoźniku i numerze przesyłki jest wprowadzana ręcznie.
3. Brak pojęcia kontenera i magazynu przeładunkowego. Rolę taką pełni zwykły magazyn, który przyjmuje zamówienie zewnętrzne i rozsyła towar wysyłkami.
4. Przyjęcia z zamówień zewnętrznych i odbiory wysyłek trafiają do jednej, umownej lokalizacji przyjęć (`REC-01`).
5. Dokumenty magazynowe są księgowane od razu (nie ma stanu roboczego dokumentu).
6. Dni w statystykach są liczone w czasie UTC.

## 1.5. Wybór technologii

Wybór technologii podyktowany był kilkoma względami: dojrzałością ekosystemu, dostępnością dokumentacji, wsparciem dla relacyjnych transakcji oraz możliwością wdrożenia na serwerze z systemem Windows.

**Platforma .NET 10 i ASP.NET Core** zapewnia wydajny, silnie typowany model programistyczny, wbudowane uwierzytelnianie JWT, mechanizm autoryzacji opartej na politykach oraz ograniczanie liczby zapytań (*rate limiting*) [9]. Silne typowanie ułatwia utrzymanie spójnego modelu domeny.

**Entity Framework Core** jest mapperem obiektowo-relacyjnym zapewniającym m.in. migracje schematu, kontrolę współbieżności za pomocą tokenów wersji wiersza (`rowversion`) oraz strategię ponawiania transakcji po błędach przejściowych [10].

**SQL Server** to relacyjna baza danych z pełnym wsparciem dla transakcji ACID, poziomów izolacji (w tym `SERIALIZABLE`), wskazówek blokad (`UPDLOCK`), kolumn wyliczanych i ograniczeń `CHECK` [8]. Te właściwości są niezbędne do zapewnienia wymagania WN1.

**Angular** (wersja 21) jest frameworkiem do budowy aplikacji jednostronicowych w TypeScript. Zastosowano samodzielne komponenty (*standalone*), sygnały do zarządzania stanem oraz bibliotekę komponentów Angular Material [11].

**Biblioteka Mediator** implementuje wzorzec mediatora z generowaniem kodu w czasie kompilacji, co pozwala na proste i szybkie zrealizowanie wzorca CQRS bez refleksji w czasie działania.

**IIS** (*Internet Information Services*) jest serwerem hostującym zarówno statyczną aplikację Angular, jak i API w trybie *in-process*; certyfikaty TLS wystawia urząd Let's Encrypt.

## 1.6. Podsumowanie rozdziału

W rozdziale przedstawiono pojęcia gospodarki magazynowej, szczególne problemy sieci oddziałów oraz uzasadniono budowę własnej symulacji w porównaniu z systemami ERP i WMS. Sformułowano 15 wymagań funkcjonalnych i 8 niefunkcjonalnych oraz zidentyfikowano cztery role użytkowników. Spośród wymagań niefunkcjonalnych najsilniej kształtują architekturę: spójność (WN1), odporność na awarie bazy historii (WN4) i ograniczenie widoczności danych do oddziału (WN2). Sposób ich spełnienia opisano w rozdziale drugim.
