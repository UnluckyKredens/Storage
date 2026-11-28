# Wstęp

Sprawne zarządzanie zapasami należy do podstawowych warunków funkcjonowania przedsiębiorstw handlowych i produkcyjnych. Gdy firma prowadzi więcej niż jeden magazyn, problem przestaje być jedynie kwestią ewidencji ilości. Pojawia się pytanie, gdzie znajduje się towar, który z oddziałów może zrealizować zamówienie klienta, kiedy należy uzupełnić zapas i w jaki sposób zagwarantować, że ten sam egzemplarz nie zostanie obiecany dwóm odbiorcom. W sieci oddziałów każda decyzja podejmowana lokalnie wpływa na obraz całości, a błędy w ewidencji (nadsprzedaż, „zagubiony" towar, rozbieżności między dokumentem a stanem fizycznym) przekładają się bezpośrednio na koszty i utratę zaufania klientów.

Rozwiązaniem klasycznym są rozbudowane systemy klasy WMS (*Warehouse Management System*) oraz moduły magazynowe systemów ERP [1], [2]. Są to produkty skomplikowane, kosztowne we wdrożeniu i trudne do zbadania „od środka" w ramach pracy dydaktycznej. Z punktu widzenia osoby uczącej się projektowania systemów informatycznych ciekawsze jest zbudowanie uproszczonego, ale kompletnego modelu takiego systemu, w którym można prześledzić wszystkie mechanizmy: od modelu danych, przez kontrolę dostępu i obsługę współbieżności, po wdrożenie i eksploatację. Stąd tytuł pracy: *Symulacja magazynu międzyoddziałowego w formie aplikacji sieciowej*.

## Uzasadnienie wyboru tematu

Wybór tematu wynika z trzech przesłanek. Po pierwsze, zagadnienie ma wyraźny charakter praktyczny: logika magazynowa (rezerwacje, dokumenty, przepływy między jednostkami) jest powszechna w handlu i logistyce, więc zdobyta wiedza jest przenośna. Po drugie, temat wymusza zmierzenie się z klasycznymi problemami inżynierii oprogramowania: spójnością danych przy równoległej pracy wielu użytkowników, bezpieczeństwem aplikacji dostępnej z Internetu oraz śledzeniem zmian (audytem). Po trzecie, aplikacja sieciowa pozwala wykorzystać współczesny zestaw technologii (platformę .NET, relacyjną bazę danych, framework Angular) i wdrożyć całość w realnym środowisku, co umożliwia weryfikację założeń w warunkach zbliżonych do produkcyjnych.

## Cel i zakres pracy

Celem głównym pracy jest zaprojektowanie, wykonanie i wdrożenie aplikacji sieciowej symulującej działanie sieci magazynów, w której oddziały współdzielą katalog towarów, lecz prowadzą własne stany magazynowe, dokumenty i procesy, a spójność danych jest zachowana mimo równoległej pracy wielu osób.

Cele szczegółowe są następujące:

1. zamodelowanie dziedziny: magazynów, lokalizacji, stanów, rezerwacji, dokumentów magazynowych, wysyłek międzyoddziałowych, zamówień do dostawców oraz zamówień ze sklepu internetowego;
2. zapewnienie spójności stanów magazynowych przy współbieżnym dostępie z wykorzystaniem transakcji, blokad i ograniczeń integralnościowych bazy danych;
3. zbudowanie mechanizmu kontroli dostępu opartego na rolach i uprawnieniach, ograniczającego widoczność danych do oddziału użytkownika;
4. zapewnienie śledzenia zmian: księgi ruchów magazynowych, dziennika audytu oraz historii zdarzeń przechowywanej w osobnej bazie danych;
5. wdrożenie systemu w środowisku sieciowym oraz weryfikacja jego poprawności, bezpieczeństwa i wydajności.

Zakres pracy obejmuje warstwę serwerową (interfejs programistyczny API wraz z bazą danych), panel pracowniczy w postaci aplikacji jednostronicowej (*Single Page Application*, SPA) oraz demonstracyjny sklep internetowy. Poza zakresem pozostają: obsługa płatności, integracja z systemami przewoźników, księgowość i fakturowanie w rozumieniu prawa podatkowego oraz obsługa fizycznych urządzeń (skanerów, drukarek etykiet) wykraczająca poza wydruki z przeglądarki. Są to świadome uproszczenia: system jest symulacją, a nie produktem gotowym do certyfikowanego użycia handlowego.

## Metodyka pracy

Prace prowadzono iteracyjnie. W każdej iteracji analizowano wybrany proces magazynowy, projektowano model danych i reguły biznesowe, implementowano je w warstwie serwerowej, a następnie dodawano odpowiedni widok w panelu. Poprawność weryfikowano ręcznie według scenariusza opartego na czterech fikcyjnych magazynach części komputerowych oraz, w zakresie wybranych reguł, testami automatycznymi opisanymi w rozdziale czwartym. Zastosowano wzorce architektoniczne opisane w literaturze: warstwową separację odpowiedzialności [3], rozdzielenie poleceń i zapytań (CQRS) [4], transakcyjną skrzynkę nadawczą (*transactional outbox*) [5] oraz optymistyczną kontrolę współbieżności [6].

## Układ pracy

Praca składa się z czterech rozdziałów, podsumowania, bibliografii oraz spisów rysunków i tabel. Rozdział pierwszy przedstawia analizę problemu: pojęcia z zakresu gospodarki magazynowej, przegląd istniejących rozwiązań, wymagania funkcjonalne i niefunkcjonalne oraz role użytkowników. Rozdział drugi zawiera projekt systemu: architekturę, model danych, automaty stanów procesów oraz model bezpieczeństwa. Rozdział trzeci opisuje implementację, ze szczególnym uwzględnieniem mechanizmów zapewniających spójność danych. Rozdział czwarty poświęcono wdrożeniu, testom i ocenie, w tym identyfikacji ograniczeń systemu. Całość zamyka podsumowanie z wnioskami i kierunkami dalszego rozwoju.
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
# Rozdział 2. Projekt systemu

## 2.1. Architektura ogólna

System składa się z trzech aplikacji komunikujących się przez protokół HTTP i wymieniających dane w formacie JSON (rys. 2.1):

```
 Sklep demo (HTML + JS) ───────┐
                               │  HTTPS / JSON
 Panel pracowniczy (Angular) ──┼──────────────►  API ASP.NET Core  ──►  SQL Server
   magazyn.krdns.pl            │                 magazynapi.krdns.pl     ├─ baza główna (Magazine)
                               │                                         └─ baza historii (MagazineHistory)
```

*Rysunek 2.1. Schemat ogólny systemu. Opracowanie własne. [Do zastąpienia diagramem graficznym.]*

Panel pracowniczy i sklep są klientami tego samego API, ale korzystają z różnych jego części: sklep wyłącznie z publicznych punktów końcowych (`/api/Storefront/...`), panel z całego interfejsu po uwierzytelnieniu. Serwer API jest jedynym komponentem mającym dostęp do baz danych.

Rozdzielenie aplikacji na dwa hosty (statyczny front i API) upraszcza wdrożenie i skalowanie, ale wymaga jawnej polityki współdzielenia zasobów między źródłami (CORS). Ponieważ uwierzytelnianie odbywa się tokenem przekazywanym w nagłówku `Authorization`, a nie ciasteczkiem, ryzyko ataków typu CSRF jest ograniczone, co uzasadnia szeroką politykę CORS [12].

### 2.1.1. Architektura warstwowa serwera

Rozwiązanie serwerowe podzielono na pięć projektów o jednokierunkowych zależnościach (rys. 2.2):

```
  MagazineAPI (kontrolery, JWT, usługi w tle, start aplikacji)
        │
        ├──► MagazineAPIApplication (komendy, zapytania, reguły, walidacja)
        │           │
        │           └──► MagazineAPIDomain (encje, enumeracje, kody uprawnień)
        │
        ├──► MagazineAPIEvent (zdarzenia i ich nasłuchiwacze)
        │
        └──► MagazineAPIInfrastructure (EF Core, mapowania, migracje, repozytoria)
```

*Rysunek 2.2. Projekty rozwiązania serwerowego. Opracowanie własne.*

- **Domain** zawiera encje i enumeracje; nie zależy od żadnej innej warstwy.
- **Application** zawiera logikę przypadków użycia w postaci komend (zmieniających stan) i zapytań (tylko odczyt). Zależy od abstrakcji (interfejsów repozytoriów), nie od konkretnej bazy danych.
- **Infrastructure** implementuje repozytoria i konfigurację bazy.
- **Event** zawiera definicje zdarzeń oraz nasłuchiwacze zapisujące historię.
- **MagazineAPI** jest warstwą prezentacji: kontrolery HTTP, uwierzytelnianie, autoryzacja, usługi działające w tle oraz kod startowy.

Takie ułożenie odpowiada zasadzie odwrócenia zależności: logika biznesowa nie zna szczegółów technicznych, a szczegóły techniczne zależą od abstrakcji [3].

### 2.1.2. Rozdzielenie poleceń i zapytań (CQRS)

Każda operacja jest reprezentowana jako obiekt: **komenda** (np. `CompleteWarehouseOperationCommand`) albo **zapytanie** (np. `GetWarehouseDashboardQuery`). Kontroler jedynie tłumaczy żądanie HTTP na komendę lub zapytanie i przekazuje je do mediatora, który wskazuje właściwy obsługiwacz (*handler*). Rozwiązanie to ma trzy zalety:

1. kontrolery są cienkie i nie zawierają logiki;
2. logikę przypadku użycia można testować bez warstwy HTTP;
3. do wszystkich komend można przezroczyście zastosować wspólne zachowanie, tu: obsługę transakcji.

Wspólne zachowanie zrealizowano jako *pipeline behavior*: dla każdej komendy (z wyjątkiem logowania) obsługiwacz wykonywany jest wewnątrz transakcji bazy danych. Zapytania nie otwierają transakcji. Pełną architekturę rozwiązań opartych na tym podejściu opisuje literatura [4].

## 2.2. Model danych

### 2.2.1. Baza główna

Baza główna zawiera dane operacyjne. Główne grupy encji przedstawia tabela 2.1.

| Grupa | Encje |
|---|---|
| Słowniki | `Category`, `UnitOfMeasure`, `Contractor`, `Product` |
| Struktura magazynowa | `Warehouse`, `Location`, `Inventory` |
| Dokumenty wewnętrzne | `WarehouseOperation`, `WarehouseOperationItem` |
| Wysyłki | `Shipment`, `ShipmentItem` |
| Zamówienia zewnętrzne | `PurchaseOrder`, `PurchaseOrderItem` |
| Sklep | `StorefrontOrder`, `StorefrontOrderItem`, `StorefrontOrderAllocation` |
| Rezerwacje i ruchy | `StockReservation`, `StockMovement` |
| Dostęp | `User`, `Role`, `Permission`, `RolePermission` |
| Infrastruktura | `AuditLog`, `DocumentNumberSequence`, `HistoryOutboxMessage` |

*Tabela 2.1. Encje bazy głównej. Opracowanie własne.*

Kluczową encją jest `Inventory`, reprezentująca stan danego produktu w danej lokalizacji (rys. 2.3). Dla pary (produkt, lokalizacja) istnieje co najwyżej jeden rekord, co wymusza unikalny indeks.

```
 Product 1───* Inventory *───1 Location *───1 Warehouse
                  │
                  ├── Quantity            (ilość całkowita)
                  ├── ReservedQuantity    (ilość zarezerwowana)
                  ├── AvailableQuantity   (kolumna wyliczana = Quantity − ReservedQuantity)
                  └── RowVersion          (token współbieżności)
```

*Rysunek 2.3. Fragment modelu danych: stan magazynowy. Opracowanie własne. [Do zastąpienia pełnym diagramem ERD.]*

Spójność stanu zapewniono na poziomie bazy danych za pomocą ograniczenia:

```sql
CHECK ([Quantity] >= 0 AND [ReservedQuantity] >= 0
       AND [ReservedQuantity] <= [Quantity])
```

Ograniczenie to jest ostatnią linią obrony: nawet błąd w logice aplikacji nie doprowadzi do zapisania stanu ujemnego lub rezerwacji większej od ilości, ponieważ baza odrzuci taką operację. Ilość dostępna jest kolumną wyliczaną i przechowywaną, dzięki czemu nie może się rozjechać z pozostałymi wartościami i może być indeksowana.

Ilości przechowywane są jako liczby dziesiętne o precyzji 18,3 (trzy miejsca po przecinku), co pozwala obsłużyć jednostki ciągłe (kilogramy, metry). Dla jednostek niepodzielnych (sztuki) reguły aplikacji wymuszają wartości całkowite (p. 3.6).

### 2.2.2. Księga ruchów i rezerwacje

Każda zmiana ilości lub rezerwacji generuje wpis w tabeli `StockMovement` zawierającym: typ ruchu, ilość przed zmianą, zmianę i ilość po zmianie (osobno dla ilości całkowitej i zarezerwowanej), dokument źródłowy, użytkownika oraz znacznik czasu. Wpisy są niemodyfikowalne. Dzięki temu dla dowolnego stanu można odtworzyć pełną historię, a suma zmian z księgi powinna być równa bieżącej ilości, co można wykorzystać jako kontrolę poprawności (w pracy zrealizowano ją jako test w rozdziale 4).

Zdefiniowano 12 typów ruchu, m.in.: przyjęcie wewnętrzne, rozchód wewnętrzny, przesunięcie (wydanie i przyjęcie), rezerwacja, zwolnienie rezerwacji, korektę, inwentaryzację i przyjęcie od dostawcy.

Rezerwacje wysyłek są zapisywane w osobnej tabeli `StockReservation` ze statusami: aktywna, zwolniona, wykorzystana, anulowana. Rezerwacje zamówień sklepu mają osobną reprezentację (`StorefrontOrderAllocation`) wiążącą pozycję zamówienia z konkretnym stanem w konkretnej lokalizacji. Dwa mechanizmy powstały historycznie; ich scalenie opisano jako kierunek rozwoju (p. 4.6).

### 2.2.3. Baza historii

Zdarzenia dotyczące zmian stanów i przebiegu wysyłek są zapisywane także w osobnej bazie (`MagazineHistory`), w tabelach `InventoryHistory` i `ShipmentHistory`. Rozdzielenie ma dwa cele. Po pierwsze, dane historyczne rosną szybciej niż operacyjne i mają inny profil dostępu (głównie dopisywanie i odczyt chronologiczny), więc korzystnie jest je przechowywać osobno. Po drugie, awaria lub przeciążenie bazy historii nie powinna wstrzymywać pracy magazynu (WN4). Konsekwencją podziału jest brak wspólnej transakcji obu baz, co rozwiązano wzorcem skrzynki nadawczej (p. 2.5).

### 2.2.4. Numeracja dokumentów

Dokumenty otrzymują numery w postaci `<ODDZIAŁ>/<TYP>/<ROK>/<NR>`, np. `WARSZAWA/PW/2026/000001`. Numer składa się z nazwy oddziału pozbawionej polskich znaków, symbolu typu dokumentu (PW, RW, MM, WZ, ZZ, SW, REQ i innych), roku i sześciocyfrowego numeru kolejnego. Numeracja jest osobna dla każdej kombinacji (magazyn, typ, rok). Licznik przechowuje tabela `DocumentNumberSequence`, a jego zwiększanie odbywa się pod blokadą wiersza, aby dwa równoległe dokumenty nie otrzymały tego samego numeru.

## 2.3. Automaty stanów procesów

Procesy biznesowe zaprojektowano jako automaty stanów. Przejścia niedozwolone są odrzucane przez serwer z komunikatem błędu.

### 2.3.1. Wysyłka międzymagazynowa

```
 Oczekuje na akceptację ─► Zaakceptowana ─► Spakowana ─► W drodze ─► Odebrana
          │                      │               │
          └──────────────────────┴───────────────┴──► Anulowana
```

*Rysunek 2.4. Automat stanów wysyłki. Opracowanie własne.*

| Przejście | Wykonuje | Skutek dla stanów |
|---|---|---|
| utworzenie | magazyn źródłowy | rezerwacja ilości w magazynie źródłowym |
| zatwierdzenie | kierownik źródła | brak zmiany (rezerwacja trwa) |
| spakowanie | kierownik źródła | odblokowanie wydruku WZ i naklejki |
| wysłanie | kierownik źródła | rezerwacja zamienia się w rozchód ze stanu źródła |
| odbiór | magazyn docelowy | przyjęcie towaru do lokalizacji przyjęć celu |
| anulowanie | kierownik źródła | zwolnienie rezerwacji (do chwili wysłania) |

*Tabela 2.2. Przejścia wysyłki i ich skutki. Opracowanie własne.*

Istotna jest asymetria dostępu: akcje po stronie źródła wykonuje wyłącznie źródło, a odbiór wyłącznie cel. Próba przyjęcia wysyłki w magazynie źródłowym kończy się odmową. Odbiór wymaga potwierdzenia pozycji (odhaczenia, zeskanowania numeru), co odwzorowuje fizyczną kontrolę dostawy.

**Prośba o wysyłkę** jest wariantem wysyłki inicjowanym przez magazyn docelowy. System sam wybiera magazyn źródłowy: taki, który ma pełne zapotrzebowanie, z największą dostępnością żądanych pozycji. Prośba, której żaden magazyn nie pokrywa, jest odrzucana.

### 2.3.2. Zamówienie ze sklepu

```
 Nowe ─► Przyjęte do realizacji ─► Spakowane ─► Wysłane
   │              │
   └──────────────┴──► Anulowane
```

*Rysunek 2.5. Automat stanów zamówienia ze sklepu. Opracowanie własne.*

Zamówienie złożone przez klienta trafia do **puli** jako „Nowe" i nie jest przypisane do żadnego magazynu. Magazyn może je **przyjąć** (przejąć z puli). W tym momencie system rezerwuje towar w tym magazynie i zamówienie przechodzi do statusu „Przyjęte". Po kompletacji pracownik oznacza je jako „Spakowane", co zdejmuje towar ze stanu, a następnie przekazuje przewoźnikowi („Wysłane"). Zamówienie nieobsłużone w terminie wygasa, a rezerwacja wraca do puli. Klient może anulować zamówienie dopóki jest „Nowe".

### 2.3.3. Zamówienie zewnętrzne

Zamówienie do dostawcy ma trzy stany: oczekuje na zatwierdzenie → zatwierdzone (po podaniu numeru faktury i dokumentu papierowego) → przyjęte (po potwierdzeniu pozycji na liście kontrolnej, z przyjęciem towaru do lokalizacji przyjęć).

## 2.4. Model bezpieczeństwa

### 2.4.1. Uwierzytelnianie

Użytkownik loguje się loginem lub adresem e-mail i hasłem. Hasła nie są przechowywane jawnie: stosuje się funkcję wyprowadzania klucza PBKDF2 z solą i liczbą iteracji zapisanymi razem ze skrótem, co pozwala w przyszłości zwiększyć koszt obliczeń bez unieważniania istniejących haseł [13]. Po poprawnym logowaniu serwer wydaje token JWT [14] zawierający identyfikator użytkownika, rolę, przypisany magazyn i **wersję bezpieczeństwa** (`security_version`).

### 2.4.2. Unieważnianie sesji

Tokeny JWT są z natury bezstanowe i niemożliwe do „wycofania" przed upływem ważności. Aby zmiana hasła, roli lub magazynu natychmiast kończyła stare sesje, zastosowano wersję bezpieczeństwa: przy każdym żądaniu serwer porównuje wartości z tokenu z aktualnymi danymi użytkownika w bazie (wersję, rolę, magazyn). Niezgodność powoduje odrzucenie tokenu. Rozwiązanie kosztuje jedno zapytanie na żądanie, ale eliminuje klasyczną wadę JWT, jaką jest wolna reakcja na zmiany uprawnień.

### 2.4.3. Autoryzacja oparta na uprawnieniach

Kontrolery są oznaczone atrybutem wskazującym wymagane uprawnienie (np. `shipments.approve`). Uprawnienia są przypisane do ról w bazie i sprawdzane **przy każdym żądaniu**, a nie zapisane w tokenie. Dzięki temu administrator może zmienić uprawnienia roli, a zmiana działa od razu, bez ponownego logowania użytkowników. Rola Administrator ma wszystkie uprawnienia z definicji.

Tabela 2.3 przedstawia macierz uprawnień ról wbudowanych.

| Uprawnienie | Administrator | Kierownik | Pracownik |
|---|:-:|:-:|:-:|
| Podgląd produktów | ✔ | ✔ | ✔ |
| Zarządzanie produktami | ✔ | ✔ | |
| Podgląd stanów | ✔ | ✔ | ✔ |
| Księgowanie dokumentów PW/RW/MM | ✔ | ✔ | |
| Podgląd magazynów i lokalizacji | ✔ | ✔ | |
| Zarządzanie magazynami | ✔ | | |
| Podgląd wysyłek | ✔ | ✔ | ✔ |
| Tworzenie wysyłek | ✔ | ✔ | ✔ |
| Akceptacja wysyłek i statystyki | ✔ | ✔ | |
| Podgląd zamówień zewnętrznych | ✔ | ✔ | ✔ |
| Tworzenie zamówień zewnętrznych | ✔ | ✔ | ✔ |
| Akceptacja zamówień zewnętrznych | ✔ | ✔ | |
| Użytkownicy, role, słowniki, audyt | ✔ | | |

*Tabela 2.3. Macierz uprawnień ról wbudowanych. Opracowanie własne.*

### 2.4.4. Zakres magazynowy

Uprawnienia odpowiadają na pytanie „co wolno", a zakres magazynowy na pytanie „na jakich danych". Użytkownik przypisany do magazynu widzi i modyfikuje wyłącznie dane tego magazynu. Administrator, nieprzypisany do żadnego, wskazuje aktywny magazyn nagłówkiem żądania. Kontekst magazynu jest dostępny dla wszystkich obsługiwaczy jako abstrakcja (`IWarehouseContext`) i każdy obsługiwacz sprawdza dostęp do zasobu (`CanAccess`) po stronie serwera. Dzięki temu zmanipulowanie interfejsu nie daje dostępu do cudzych danych.

### 2.4.5. Ochrona publicznych punktów końcowych

Sklep wymaga publicznego dostępu, co wystawia API na nadużycia. Zastosowano:

- **limity zapytań** na adres IP w oknie jednej minuty: logowanie 10, składanie zamówień 20, śledzenie 120;
- **klucz idempotencji** dla zamówień: ponowne wysłanie tego samego żądania (np. po utracie odpowiedzi) zwraca pierwotne zamówienie, a użycie klucza z innymi danymi jest odrzucane na podstawie odcisku (skrótu) treści żądania;
- **token śledzenia** w postaci 256-bitowej liczby losowej, praktycznie niemożliwej do odgadnięcia;
- **ograniczenia rozmiaru** żądania (256 KB) i liczby pozycji (100) oraz centralną walidację długości pól i formatu adresu e-mail.

## 2.5. Spójność danych i zdarzenia

### 2.5.1. Transakcje i poziom izolacji

Wszystkie komendy wykonywane są w transakcji o poziomie izolacji `SERIALIZABLE`, najsilniejszym ze standardowych poziomów [8]. Gwarantuje on wynik równoważny wykonaniu transakcji jedna po drugiej, co eliminuje anomalie takie jak odczyt fantomów, kosztem większej liczby blokad i możliwości zakleszczeń. Błędy przejściowe (w tym zakleszczenia) obsługuje strategia ponawiania EF Core: transakcja jest wykonywana ponownie od początku.

Dla newralgicznego miejsca, czyli rezerwacji stanu, dodatkowo zastosowano jawną blokadę aktualizacji wierszy (`UPDLOCK`), aby dwie równoległe rezerwacje tego samego produktu były wykonywane kolejno.

### 2.5.2. Optymistyczna kontrola współbieżności

Encje o istotnym znaczeniu (stan, wysyłka, zamówienie sklepu) mają kolumnę `RowVersion`. Przy zapisie EF Core dołącza jej wartość do warunku `UPDATE`; jeśli wiersz został zmieniony przez inną transakcję, aktualizacja nie obejmie żadnego wiersza i zgłaszany jest wyjątek współbieżności, tłumaczony na odpowiedź HTTP 409 (konflikt) [6]. Zabezpiecza to przed utraconą aktualizacją także poza miejscami objętymi blokadami jawnymi.

### 2.5.3. Skrzynka nadawcza (outbox)

Zapis zdarzenia do bazy historii w tej samej operacji co zmiana stanu wymagałby transakcji rozproszonej obejmującej dwie bazy. Zamiast tego zastosowano wzorzec transakcyjnej skrzynki nadawczej [5] (rys. 2.6):

```
 [transakcja w bazie głównej]               [usługa w tle co 2 s]
   zmiana stanu                              odczyt nieprzetworzonych wiadomości
   + wpis w HistoryOutboxMessages   ──────►  zapis w bazie historii (idempotentny)
   commit                                    oznaczenie wiadomości jako przetworzonej
```

*Rysunek 2.6. Przepływ zdarzeń historii przez skrzynkę nadawczą. Opracowanie własne.*

Wpis w skrzynce powstaje w tej samej transakcji co zmiana stanu, więc albo istnieją oba, albo żaden. Osobna usługa w tle odczytuje nieprzetworzone wiadomości i zapisuje je w bazie historii. Zapis jest idempotentny (przed dodaniem sprawdzane jest, czy rekord o danym identyfikatorze już istnieje), więc ponowienie po awarii nie tworzy duplikatów. Gwarancją jest dostarczenie **co najmniej raz**, przy opóźnieniu rzędu 2–3 sekund; takie opóźnienie jest akceptowalne dla historii (stąd w interfejsie zdarzenia wysyłki pojawiają się z niewielkim opóźnieniem).

## 2.6. Projekt interfejsu użytkownika

Panel jest aplikacją jednostronicową z leniwie ładowanymi modułami funkcjonalnymi: `dashboard`, `inventory`, `management`, `purchase-orders`, `shipments` i `storefront`. Menu boczne pokazuje wyłącznie pozycje dostępne dla uprawnień użytkownika; dodatkowo trasy są chronione strażnikami (*guards*). Należy podkreślić, że ukrycie pozycji menu i blokada trasy służą wyłącznie wygodzie użytkownika, a faktyczne egzekwowanie uprawnień odbywa się po stronie serwera.

Ujednolicenie interfejsu kartotek (produkty, kategorie, jednostki, kontrahenci i inne) osiągnięto przez klasy bazowe: stronę listy (`entity-list-page`), okno edycji (`entity-dialog`) i serwis dostępu do API (`entity-api.service`). Dodanie nowej kartoteki sprowadza się do określenia kolumn i formularza, bez powielania logiki stronicowania, wyszukiwania i obsługi błędów.

Architekturę frontu podzielono na trzy warstwy: `features` (moduły funkcjonalne), `core` (uwierzytelnianie, układ strony, klasy bazowe) i `shared` (komponenty wielokrotnego użytku). Zależności są jednokierunkowe (`shared` nie zna `core` ani `features`, a `core` nie zna `features`; moduły funkcjonalne nie importują się nawzajem), co jest sprawdzane regułami ESLint w ramach polecenia `npm run lint`.

## 2.7. Podsumowanie rozdziału

Zaprojektowano system trójkomponentowy o architekturze warstwowej, z podziałem na polecenia i zapytania. Model danych wymusza spójność na poziomie bazy (ograniczenia, kolumny wyliczane, tokeny wersji), a procesy odwzorowano automatami stanów. Model bezpieczeństwa łączy uprawnienia sprawdzane w bazie z zakresem magazynowym i unieważnianiem sesji. Rozproszenie danych między dwie bazy rozwiązano skrzynką nadawczą. Implementację opisano w rozdziale trzecim.
# Rozdział 3. Implementacja

## 3.1. Struktura repozytorium i konfiguracja

Repozytorium zawiera cztery części: `MagazineAPI/` (rozwiązanie serwerowe), `Magazine-SPA/` (panel), `StorefrontDemo/` (sklep demonstracyjny w czystym HTML i JavaScript) oraz `seeds/` (dane testowe i scenariusz). Łącznie jest to ok. 32 tys. linii kodu C# i ok. 13 tys. linii TypeScript, HTML i SCSS.

Konfiguracja wymagana do uruchomienia (łańcuchy połączeń z oboma bazami, sekret JWT, dane początkowego administratora) nie jest zapisana w repozytorium. Plik `appsettings.json` zawiera puste wartości, a rzeczywiste wartości dostarczane są plikiem lokalnym (poza kontrolą wersji) lub zmiennymi środowiskowymi. Przy starcie klasa `ConfigurationValidator` sprawdza, czy sekret JWT ma co najmniej 32 bajty, czy podano wystawcę i odbiorcę tokenu, czy czas ważności mieści się w zakresie 1–1440 minut, oraz czy podano oba łańcuchy połączeń. Aplikacja odmawia uruchomienia z czytelnym komunikatem, gdy którykolwiek warunek nie jest spełniony. Jest to przykład zasady *fail fast*: błąd konfiguracji ujawnia się natychmiast, a nie dopiero przy pierwszym żądaniu.

Przy starcie aplikacja stosuje migracje obu baz i, jeśli włączono opcję `InitialAdmin` i administrator nie istnieje, zakłada jego konto. Procedura jest bezpieczna dla danych: niczego nie usuwa, a kolejne uruchomienia nie tworzą drugiego administratora.

## 3.2. Przetwarzanie żądania

Żądanie HTTP przechodzi przez następujące etapy: CORS, pliki statyczne, obsługa wyjątków, uwierzytelnienie, autoryzacja, ograniczanie zapytań, kontroler. Globalny obsługiwacz wyjątków tłumaczy wyjątki domenowe na kody HTTP:

| Wyjątek | Kod HTTP |
|---|---|
| `CommandValidationException` | 400 |
| `ForbiddenOperationException` | 403 |
| `ResourceNotFoundException` | 404 |
| `ResourceConflictException`, wyjątki współbieżności i bazy | 409 |
| pozostałe | 500 (z ogólnym komunikatem, szczegóły tylko w dzienniku) |

*Tabela 3.1. Mapowanie wyjątków na kody odpowiedzi. Opracowanie własne.*

Szczegóły błędów wewnętrznych nie są zwracane klientowi, co ogranicza ujawnianie informacji o systemie. Wyjątki biznesowe niosą komunikaty po polsku, wyświetlane użytkownikowi bezpośrednio.

## 3.3. Transakcje

### 3.3.1. Zachowanie potoku dla komend

Wspólną obsługę transakcji zrealizowano w jednym miejscu, jako zachowanie potoku mediatora:

```csharp
public async ValueTask<TResponse> Handle(TMessage message,
    MessageHandlerDelegate<TMessage, TResponse> next, CancellationToken ct)
{
    if (message is not IBaseCommand || message is LoginUserCommand)
        return await next(message, ct);

    TResponse result = default!;
    await unitOfWork.ExecuteInTransactionAsync(
        async token => result = await next(message, token), ct);
    return result;
}
```

*Listing 3.1. Zachowanie potoku otaczające komendy transakcją (`CommandTransactionBehavior`).*

Każda komenda (z wyjątkiem logowania, które niczego nie zapisuje) jest wykonywana w transakcji, a zapytania pozostają poza nią. Dzięki temu autor obsługiwacza nie musi pamiętać o transakcji, a całą operację cechuje atomowość: jeśli którykolwiek krok zgłosi wyjątek, wszystkie zmiany są wycofywane.

### 3.3.2. Jednostka pracy

```csharp
public async Task ExecuteInTransactionAsync(
    Func<CancellationToken, Task> operation, CancellationToken ct = default)
{
    if (dbContext.Database.CurrentTransaction is not null)
    {
        await operation(ct);   // transakcja już trwa: dołącz do niej
        return;
    }
    var strategy = dbContext.Database.CreateExecutionStrategy();
    await strategy.ExecuteAsync(async () =>
    {
        dbContext.ChangeTracker.Clear();
        await using var tx = await dbContext.Database
            .BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await operation(ct);
        await dbContext.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
    });
}
```

*Listing 3.2. Jednostka pracy z ponawianiem i poziomem izolacji `SERIALIZABLE` (`UnitOfWork`).*

Dwie cechy zasługują na uwagę. Po pierwsze, jeśli transakcja już trwa (wywołanie zagnieżdżone, np. generator numerów wywołany z obsługiwacza komendy), operacja dołącza do niej zamiast otwierać nową, co upraszcza kompozycję. Po drugie, całość opakowano strategią ponawiania: w razie błędu przejściowego (m.in. zakleszczenia wybranego jako ofiara) wykonywana jest od początku, po wyczyszczeniu śledzonych encji, tak aby ponowienie nie widziało stanu z nieudanej próby. Konsekwencją jest wymóg, by operacje wewnątrz były powtarzalne, czyli nie miały skutków ubocznych poza bazą.

## 3.4. Rezerwacja towaru

Rezerwacja jest najbardziej newralgicznym fragmentem systemu, ponieważ wiele równoległych procesów sięga po te same wiersze stanów. W przypadku przyjęcia zamówienia ze sklepu przez magazyn zastosowano jawną blokadę aktualizacji:

```csharp
var inventories = await dbContext.Inventory
    .FromSqlInterpolated($@"SELECT * FROM [Inventory] WITH (UPDLOCK, ROWLOCK)
                            WHERE [ProductId] = {item.ProductId}")
    .Include(i => i.Location)
    .Where(i => i.Location.WarehouseId == selectedWarehouse.WarehouseId)
    .OrderBy(i => i.Location.LocationCode)
    .ToArrayAsync(ct);

var remaining = item.Quantity;
foreach (var inventory in inventories)
{
    if (remaining <= 0) break;
    var take = Math.Min(inventory.AvailableQuantity, remaining);
    if (take <= 0) continue;
    inventory.ReservedQuantity += take;
    // ... zapis alokacji i ruchu
    remaining -= take;
}
if (remaining > 0)
    throw new CommandValidationException(
        "Magazyn nie ma wystarczającego stanu dla całego zamówienia.");
```

*Listing 3.3. Rezerwacja z blokadą aktualizacji (fragment `StorefrontController`).*

Wskazówka `UPDLOCK` powoduje, że odczytane wiersze są blokowane do końca transakcji w trybie aktualizacji. Druga transakcja próbująca zarezerwować ten sam produkt poczeka, a po zwolnieniu blokady zobaczy już zaktualizowane wartości. Pozwala to uniknąć klasycznego błędu „odczytaj–sprawdź–zapisz", w którym dwie transakcje odczytują tę samą ilość dostępną i obie ją rezerwują. Wiersze są przeglądane w kolejności kodu lokalizacji, a towar pobierany z kolejnych lokalizacji, aż do pokrycia zamówienia. Jeżeli zapotrzebowania nie da się pokryć w całości w jednym magazynie, operacja kończy się błędem, a transakcja wycofuje wszystkie wcześniejsze rezerwacje tego zamówienia.

Zamówienie ze sklepu musi zmieścić się w jednym magazynie. Przy wstępnej weryfikacji (czy w ogóle istnieje taki magazyn) wybierany jest ten, który po realizacji zostaje z najmniejszą nadwyżką, a przy remisie ten o niższej nazwie. Kryterium „najmniejszej nadwyżki" pozwala zachować duże zapasy tam, gdzie mogą być potrzebne do dużych zamówień.

Wysyłki rezerwują towar analogicznie, z tą różnicą, że rezerwacje zapisywane są jako osobne rekordy `StockReservation` powiązane z pozycją wysyłki. Przy wysłaniu rezerwacje są „wykorzystywane": ilość całkowita i zarezerwowana maleją jednocześnie, a rezerwacja przechodzi w stan „wykorzystana".

## 3.5. Dokumenty magazynowe

Księgowanie dokumentów PW, RW, MM, korekt i inwentaryzacji obsługuje jedna komenda (`CompleteWarehouseOperationCommand`). Rodzaj dokumentu wybiera rozgałęzienie, a walidacja odbywa się przed jakąkolwiek zmianą stanu. Sprawdzane są kolejno: istnienie i aktywność produktu, istnienie lokalizacji, dostęp użytkownika do magazynu, przynależność wszystkich lokalizacji do jednego magazynu, reguły ilości oraz warunki specyficzne dla typu (np. RW wymaga lokalizacji źródłowej i ilości dodatniej, a MM dwóch różnych lokalizacji).

Przykład reguły dla rozchodu:

```csharp
var inventory = await GetExistingInventoryAsync(item.ProductId, sourceLocation.Id, ct);
if (inventory.AvailableQuantity < item.Quantity)
    throw new CommandValidationException("Brak wystarczającej dostępnej ilości dla RW.");
inventory.Quantity -= item.Quantity;
await inventoryRepository.UpdateAsync(inventory, ct);
await RecordMovementAsync(/* typ ruchu, ilość przed, zmiana, ilość po ... */);
```

*Listing 3.4. Fragment obsługi rozchodu wewnętrznego (RW).*

Sprawdzana jest ilość **dostępna**, a nie całkowita, dzięki czemu towaru zarezerwowanego pod wysyłkę lub zamówienie nie da się „zabrać" dokumentem wewnętrznym. Przy korekcie i inwentaryzacji ilość docelowa nie może być niższa niż ilość zarezerwowana, ponieważ naruszałoby to ograniczenie bazy, a przede wszystkim obietnice złożone innym procesom.

## 3.6. Reguły ilości

Klasa `QuantityRules` jest wspólnym miejscem walidacji ilości dla wszystkich procesów (dokumenty, wysyłki, zamówienia, sklep):

```csharp
public static void Ensure(decimal quantity, string? unitSymbol, bool allowZero = false)
{
    if (quantity < 0 || (!allowZero && quantity == 0))
        throw new CommandValidationException("Ilość musi być większa od zera.");
    if (quantity > MaxQuantity)  // 1 000 000
        throw new CommandValidationException($"Ilość nie może przekraczać {MaxQuantity:N0}.");
    if (decimal.Round(quantity, 3) != quantity)
        throw new CommandValidationException("Ilość może mieć najwyżej 3 miejsca po przecinku.");
    if (quantity != decimal.Truncate(quantity) && !AllowsFraction(unitSymbol))
        throw new CommandValidationException("Ilość musi być liczbą całkowitą dla tej jednostki miary.");
}
```

*Listing 3.5. Reguły ilości (`QuantityRules`).*

Ułamki są dozwolone wyłącznie dla jednostek ciągłych (`kg`, `g`, `t`, `m`, `mb`, `cm`, `mm`, `l`, `ml`, `m2`, `m3`). Dla jednostek niepodzielnych, takich jak sztuki, wartość ułamkowa jest błędem. Zebranie reguł w jednej klasie zapobiega rozbieżnościom między procesami, a zmiana (np. dodanie nowej jednostki ciągłej) wymaga edycji jednego miejsca.

## 3.7. Numeracja dokumentów

Generator numerów (`DocumentNumberGenerator`) pobiera licznik dla kombinacji (magazyn, typ, rok) z blokadą aktualizacji, zwiększa go i zapisuje w tej samej transakcji, co dokument:

```csharp
var sequence = await dbContext.DocumentNumberSequences
    .FromSqlInterpolated($@"SELECT * FROM [DocumentNumberSequences] WITH (UPDLOCK, ROWLOCK)
        WHERE [WarehouseId] = {warehouseId} AND [DocumentType] = {type} AND [Year] = {year}")
    .SingleOrDefaultAsync(ct);
if (sequence is null) { /* utwórz licznik z wartością 0 */ }
sequence.LastNumber += 1;
```

*Listing 3.6. Fragment generatora numerów.*

Ponieważ blokada trwa do końca transakcji dokumentu, a inkrementacja jest jej częścią, numery są ciągłe: wycofanie dokumentu wycofuje też zwiększenie licznika, więc nie powstają luki w numeracji. Cena to serializacja dokumentów tego samego typu w danym magazynie, akceptowalna dla skali symulacji.

## 3.8. Uwierzytelnianie i autoryzacja

### 3.8.1. Weryfikacja tokenu

Poza standardową walidacją podpisu, wystawcy, odbiorcy i terminu ważności, zdarzenie `OnTokenValidated` porównuje dane z tokenu z danymi w bazie:

```csharp
var user = await db.Users.AsNoTracking()
    .SingleOrDefaultAsync(u => u.Id == userId, ct);
if (user is null || user.SecurityVersion != version ||
    principal.FindFirstValue("role_id") != user.RoleId.ToString() ||
    warehouseClaim != user.WarehouseId?.ToString())
{
    context.Fail("Dane sesji zmieniły się. Zaloguj się ponownie.");
    return;
}
```

*Listing 3.7. Porównanie tokenu z aktualnym stanem użytkownika.*

Przy zmianie hasła, roli lub przypisanego magazynu wersja bezpieczeństwa rośnie, a wszystkie wcześniej wydane tokeny tracą ważność. Użytkownik przypisany do magazynu A nie zachowa dostępu po przeniesieniu do magazynu B, a rola nie jest „zamrożona" w tokenie.

### 3.8.2. Sprawdzanie uprawnień

Własny dostawca polityk tworzy politykę na podstawie nazwy uprawnienia podanej w atrybucie, a obsługiwacz wymagania pyta bazę, czy rola użytkownika ma dane uprawnienie:

```csharp
return await dbContext.Users.AsNoTracking().AnyAsync(user =>
    user.Id == userId &&
    (user.RoleId == RoleIds.Administrator ||
     user.Role.RolePermissions.Any(rp => rp.Permission.Code == permissionCode)));
```

*Listing 3.8. Zapytanie o uprawnienie (`RolePermissionRepository`).*

Zaletą jest natychmiastowość zmian uprawnień. Kosztem jest dodatkowe zapytanie na każde żądanie. W razie potrzeby zoptymalizowanie sprowadzi się do krótkotrwałego buforowania wyników, z unieważnianiem przy zmianie roli.

### 3.8.3. Skróty haseł

```csharp
var salt = RandomNumberGenerator.GetBytes(16);
var key = Rfc2898DeriveBytes.Pbkdf2(password, salt, 100_000,
                                    HashAlgorithmName.SHA512, 32);
return string.Join('.', 100_000, Convert.ToBase64String(salt), Convert.ToBase64String(key));
```

*Listing 3.9. Wyznaczanie skrótu hasła.*

Skrót zapisywany jest w formacie `iteracje.sól.klucz`, a porównanie przy weryfikacji używa funkcji działającej w stałym czasie (`CryptographicOperations.FixedTimeEquals`), co zapobiega atakom opartym na pomiarze czasu porównania. Zapisanie liczby iteracji razem ze skrótem umożliwia jej zwiększenie bez unieważniania istniejących haseł.

## 3.9. Skrzynka nadawcza i historia

Nasłuchiwacze zdarzeń nie zapisują do bazy historii bezpośrednio. Dla encji historii repozytorium dopisuje do bazy głównej wiadomość w tabeli skrzynki, serializując rekord do formatu JSON:

```csharp
operationalContext.HistoryOutboxMessages.Add(new HistoryOutboxMessage {
    Id = id, EntityType = typeof(TEntity).Name,
    Payload = JsonSerializer.Serialize(entity), CreatedOnUtc = DateTime.UtcNow });
await operationalContext.SaveChangesAsync(ct);
```

*Listing 3.10. Zapis wiadomości do skrzynki nadawczej (`HistoryRepository`).*

Zapis ten odbywa się w trwającej transakcji komendy. Usługa w tle (`HistoryOutboxProcessor`) co dwie sekundy odczytuje do 100 najstarszych nieprzetworzonych wiadomości, zapisuje odpowiadające im rekordy w bazie historii (pomijając te, które już tam są) i oznacza wiadomość jako przetworzoną. Błąd połączenia z bazą historii jest logowany, a wiadomości pozostają w skrzynce do następnej próby, co spełnia wymaganie WN4.

## 3.10. Zamówienia sklepu

### 3.10.1. Składanie zamówienia

Składanie zamówienia jest punktem publicznym, więc wymagało najstaranniejszego zabezpieczenia. Wykonywane kroki: weryfikacja danych klienta i koszyka; scalenie powtórzonych pozycji; sprawdzenie reguł ilości dla jednostki miary każdego produktu; obliczenie odcisku żądania (SHA-256 z danych klienta i pozycji); obsługa klucza idempotencji; sprawdzenie, czy produkty są aktywne; sprawdzenie, czy istnieje magazyn mogący pokryć całość; wygenerowanie numeru, tokenu śledzenia (256 bitów losowych danych kodowanych szesnastkowo) i zapis zamówienia z audytem.

Całość wykonywana jest pod globalną blokadą aplikacyjną (`sp_getapplock`), która szereguje składanie zamówień. Upraszcza to rozumowanie o poprawności kosztem przepustowości: równoległe zamówienia czekają na siebie (limit oczekiwania 15 s).

### 3.10.2. Pula i przyjęcie

Zamówienie po złożeniu nie jest przypisane do magazynu. Pracownicy widzą pulę zamówień oczekujących wraz z informacją, czy ich magazyn może je zrealizować w całości. Przyjęcie zamówienia przez magazyn (`claim`) rezerwuje towar i przypisuje zamówienie. Jeżeli czas oczekiwania minął, zamówienie jest anulowane, a rezerwacja zwolniona.

### 3.10.3. Wygasanie

Usługa w tle co 15 sekund wyszukuje zamówienia „nowe" i „przyjęte" po terminie ważności i zwalnia ich rezerwacje, każde w osobnej transakcji. Zwolnienie przywraca dostępność towaru, zapisuje ruch typu „zwolnienie rezerwacji" i oznacza zamówienie jako anulowane.

## 3.11. Walidacja wejścia

Centralny filtr akcji (`RequestValidationFilter`) przegląda wszystkie obiekty żądań należące do przestrzeni nazw aplikacji i stosuje reguły zależne od nazwy właściwości: maksymalne długości tekstów (np. login 100, e-mail 255, adres 500), format adresu e-mail, zakres i precyzję liczb dziesiętnych (2 miejsca dla cen, 3 dla ilości) oraz maksymalną liczbę elementów kolekcji (100) i głębokość zagnieżdżenia (8). Rozwiązanie jest zwięzłe i obejmuje także nowo dodawane żądania, bez konieczności adnotowania każdego pola. Wadą jest sprzężenie reguł z nazwami właściwości: rozwiązaniem alternatywnym, bardziej jawnym, byłoby użycie atrybutów walidacyjnych lub biblioteki walidującej.

## 3.12. Implementacja panelu

### 3.12.1. Obsługa sesji

Po zalogowaniu token jest zapisywany w pamięci przeglądarki (`localStorage`), a interceptor HTTP dodaje go do żądań kierowanych do API. Interceptor działa tylko dla adresów należących do skonfigurowanego API, co zapobiega wysłaniu tokenu do innego serwera. Dla administratora dołączany jest również nagłówek wskazujący aktywny magazyn. Drugi interceptor przy odpowiedzi 401 wylogowuje użytkownika i przekierowuje go do logowania, zapamiętując adres docelowy.

Dla żądań zależnych od magazynu (stany, wysyłki, zamówienia, dashboard) zastosowano anulowanie w locie: przy zmianie aktywnego magazynu trwające żądania poprzedniego magazynu są przerywane, aby spóźniona odpowiedź nie nadpisała widoku danymi niewłaściwego oddziału.

Zapis tokenu w `localStorage` jest rozwiązaniem prostym, lecz wystawia go na kradzież w razie podatności typu XSS. Ryzyko ograniczono przez unikanie wstawiania niezaufanego HTML w kodzie panelu oraz przez escapowanie danych w oknach wydruku; dalsze wzmocnienie (nagłówek CSP, ciasteczka `HttpOnly`) opisano w p. 4.6.

### 3.12.2. Wydruki

Wydruki dokumentów (WZ, naklejki, dokumenty sprzedaży) generowane są po stronie przeglądarki: powstaje dokument HTML, w którym dane są poddawane escapowaniu, i otwierane jest okno drukowania. Kody QR i kreskowe tworzą biblioteki `qrcode` i `jsbarcode`. Podejście nie wymaga serwera wydruków, a dzięki escapowaniu dane pochodzące od klienta sklepu (nazwa, adres) nie mogą wstrzyknąć kodu do okna wydruku.

### 3.12.3. Dashboard

Panel kierownika prezentuje alerty (produkt poniżej minimum lub optimum), kafelki sumaryczne, wykres przepływu towaru (przyjęcia, wydania, saldo, z przełącznikiem 7/30/90 dni i tabelą alternatywną dla dostępności) oraz statystyki sprzedaży: najlepiej i najsłabiej sprzedające się produkty. Wykresy wykorzystują bibliotekę ApexCharts. Statystyki przepływu liczą wysyłki i przesunięcia MM jako wydanie w jednym magazynie i przyjęcie w drugim.

## 3.13. Sklep demonstracyjny

Sklep jest oddzielną aplikacją w czystym JavaScripcie, obsługującą listę produktów, koszyk (zapisywany w `localStorage` przeglądarki), składanie zamówienia i śledzenie po tokenie. Wszystkie dane pochodzące z API są escapowane przed wstawieniem do DOM. Służy jako dowód, że API może obsłużyć dowolnego klienta, a także jako generator ruchu na potrzeby testów. Biblioteka kliencka (`sw.js`) udostępniana przez API ułatwia osadzenie sklepu na dowolnej stronie.

## 3.14. Podsumowanie rozdziału

Spójność danych zapewniono kilkoma uzupełniającymi się mechanizmami: ograniczeniami bazy, transakcjami o wysokim poziomie izolacji, blokadami jawnymi w miejscach krytycznych oraz tokenami wersji. Bezpieczeństwo oparto na tokenach z wersją bezpieczeństwa, uprawnieniach sprawdzanych w bazie i zakresie magazynowym. Historię zdarzeń odseparowano od bazy operacyjnej wzorcem skrzynki nadawczej. Sposób weryfikacji tych mechanizmów opisano w rozdziale czwartym.
# Rozdział 4. Wdrożenie, testy i ocena

> **Uwaga dla autora.** Punkty 4.1, 4.2 i 4.6 oparto na faktach z analizy kodu i środowiska. Wyniki liczbowe w punktach 4.3–4.5 oznaczono jako `[WYNIK]`: aplikacja nie ma jeszcze automatycznych testów, więc te pomiary trzeba wykonać i wpisać własne wartości. Kod testów podano jako propozycję do uruchomienia. Nie wolno przepisywać wyników, których się nie uzyskało.

## 4.1. Środowisko wdrożenia

System wdrożono na serwerze z systemem Windows i usługą IIS 10. Panel Angular jest serwowany jako statyczne pliki spod adresu `magazyn.krdns.pl`, a API działa w trybie *in-process* pod adresem `magazynapi.krdns.pl`. Obie domeny zapewnia usługa dynamicznego DNS. Połączenia szyfrowane są protokołem HTTPS (TLS 1.3, certyfikat wystawiony przez Let's Encrypt). Baza danych to SQL Server z dwiema bazami: `Magazine` i `MagazineHistory`.

Weryfikacja środowiska z zewnątrz wykazała:

- panel dostępny po HTTPS przez HTTP/2, a nieuwierzytelnione żądanie do zasobu chronionego (`/api/Users`) zwraca 401;
- dokumentacja Swagger jest wyłączona poza środowiskiem deweloperskim (odpowiedź 404);
- publiczne punkty końcowe sklepu odpowiadają bez uwierzytelnienia, zgodnie z założeniami;
- wywołanie wstępne CORS dopuszcza dowolne źródło i metody `GET, POST, PUT, DELETE, OPTIONS`.

Konfiguracja produkcyjna (sekret JWT, łańcuchy połączeń) przekazywana jest spoza repozytorium (plik lokalny lub zmienne środowiskowe). Typowy proces wdrożenia obejmuje budowę (`dotnet publish`, `ng build`), skopiowanie plików na serwer i ponowne uruchomienie puli aplikacji; migracje bazy wykonują się samoczynnie przy starcie API. `[UZUPEŁNIJ: opisz rzeczywisty sposób wdrażania na Twoim serwerze.]`

## 4.2. Strategia testowania

Przyjęto trzy poziomy testów:

1. **Testy jednostkowe** reguł niezależnych od bazy: `QuantityRules`, skróty haseł, wybór magazynu.
2. **Testy integracyjne** z rzeczywistym SQL Server, uruchamianym w kontenerze (biblioteka Testcontainers): transakcje, blokady, ograniczenia, outbox.
3. **Testy scenariuszowe (ręczne)** według scenariusza sieci czterech magazynów części komputerowych z katalogiem 87 pozycji.

Testy integracyjne muszą używać prawdziwego SQL Server, a nie bazy w pamięci, ponieważ weryfikowane mechanizmy (poziomy izolacji, wskazówki `UPDLOCK`, ograniczenia `CHECK`, kolumny wyliczane) nie są wiernie odwzorowywane przez zamienniki.

### 4.2.1. Scenariusz ręczny

Scenariusz obejmuje pełen cykl życia towaru: utworzenie czterech magazynów (Gdańsk jako przeładunkowy, Kraków jako główny, Warszawa i Poznań jako regionalne), przyjęcie dostawy zamówieniem zewnętrznym w Gdańsku, rozesłanie towaru wysyłkami, sprzedaż ze sklepu, uzupełnianie zapasów prośbami o wysyłkę, korekty i inwentaryzację oraz odczyt statystyk przez kierownika. Wszystkie wielkości w scenariuszu są deterministyczne, więc wynik każdego kroku można porównać z oczekiwanym.

Listę kontrolną uzupełniono sprawdzeniem reguł negatywnych, m.in.:

| Przypadek | Oczekiwany wynik |
|---|---|
| RW ponad stan | odmowa, stan bez zmian |
| PW 0,5 szt. dla jednostki `szt.` | odmowa (ilość całkowita) |
| PW 0,5 dla jednostki `m` | przyjęte |
| PW powyżej 1 000 000 | odmowa |
| PW produktu nieaktywnego | odmowa |
| wysyłka do tego samego magazynu | odmowa |
| przyjęcie wysyłki w magazynie źródłowym | odmowa dostępu |
| 11. próba logowania w minucie z jednego IP | odpowiedź 429 |
| pracownik: lista użytkowników | odpowiedź 403 |
| odebranie uprawnienia roli | odmowa przy kolejnym żądaniu, bez ponownego logowania |

*Tabela 4.1. Wybrane przypadki negatywne scenariusza kontrolnego. Opracowanie własne.*

## 4.3. Testy automatyczne (propozycja)

### 4.3.1. Test współbieżnej rezerwacji

Najważniejszym testem jest sprawdzenie głównej obietnicy systemu: że nie dojdzie do nadsprzedaży. Test uruchamia równolegle wiele prób rezerwacji tego samego, ograniczonego zapasu i sprawdza, że suma przyznanych rezerwacji nie przekracza stanu:

```csharp
[Fact]
public async Task ParallelReservations_NeverExceedAvailableStock()
{
    // Arrange: produkt w jednej lokalizacji, stan = 10, jednostka "szt."
    await SeedInventoryAsync(productId, locationId, quantity: 10);

    // Act: 30 równoległych prób rezerwacji po 1 szt.
    var results = await Task.WhenAll(Enumerable.Range(0, 30)
        .Select(_ => TryReserveAsync(productId, quantity: 1)));

    // Assert
    results.Count(r => r.Succeeded).Should().Be(10);
    var inv = await GetInventoryAsync(productId, locationId);
    inv.ReservedQuantity.Should().Be(10);
    inv.AvailableQuantity.Should().Be(0);
}
```

*Listing 4.1. Propozycja testu współbieżnej rezerwacji.*

Test ma dwie wartości: potwierdza poprawność mechanizmów blokad oraz jest odtwarzalnym dowodem, który można zamieścić w pracy. Warto powtórzyć go dla różnych liczb wątków i zmierzyć odsetek prób zakończonych ponowieniem po zakleszczeniu.

### 4.3.2. Test spójności księgi ruchów

Dla zbioru losowych operacji (PW, RW, MM, korekty, wysyłki) po zakończeniu sprawdzana jest tożsamość: dla każdego stanu suma zmian ilości z księgi ruchów jest równa bieżącej ilości, a suma zmian rezerwacji równa bieżącej ilości zarezerwowanej. Naruszenie tożsamości wskazuje operację zmieniającą stan z pominięciem księgi.

### 4.3.3. Test skrzynki nadawczej

Scenariusze: (a) po operacji w skrzynce istnieje wiadomość, a po przetworzeniu rekord w historii; (b) ponowne przetworzenie tej samej wiadomości nie tworzy duplikatu; (c) przy niedostępnej bazie historii operacja magazynowa kończy się powodzeniem, a wiadomości czekają na kolejną próbę.

### 4.3.4. Testy reguł ilości i haseł

Testy jednostkowe `QuantityRules` (wartości graniczne: 0, 0,001, 1 000 000, 1 000 000,001, ułamki dla jednostek ciągłych i niepodzielnych) oraz funkcji skrótu haseł (poprawne hasło, błędne hasło, uszkodzony format skrótu).

### 4.3.5. Testy autoryzacji

Macierz „rola × punkt końcowy": dla każdej pary sprawdzana jest odpowiedź (200/403/401) zgodna z macierzą uprawnień z tabeli 2.3, a dla użytkowników przypisanych do magazynu A odmowa dostępu do zasobów magazynu B.

## 4.4. Test obciążeniowy (propozycja)

Cel: wyznaczyć przepustowość i czas odpowiedzi dla operacji typowych i krytycznych. Proponuje się narzędzie k6 lub NBomber, z trzema profilami:

| Profil | Opis | Mierzone |
|---|---|---|
| odczyt | lista stanów, dashboard | czas odpowiedzi (p50, p95), błędy |
| zapis | księgowanie PW/RW | przepustowość, liczba ponowień po zakleszczeniu |
| sklep | składanie zamówień | przepustowość pod blokadą aplikacyjną, odsetek 429 |

*Tabela 4.2. Profile testu obciążeniowego. Opracowanie własne.*

Wyniki należy zestawić w tabeli (`[WYNIK]`) i opatrzyć komentarzem o ograniczeniach środowiska (sprzęt, wspólne zasoby serwera, sieć). Spodziewane ograniczenie, które test powinien zweryfikować, to wpływ poziomu `SERIALIZABLE` i blokady aplikacyjnej na przepustowość zapisu.

## 4.5. Ocena spełnienia wymagań

| Wymaganie | Sposób weryfikacji | Wynik |
|---|---|---|
| WN1 spójność | test 4.3.1, ograniczenie `CHECK`, test 4.3.2 | `[WYNIK]` |
| WN2 bezpieczeństwo | macierz autoryzacji 4.3.5, scenariusz ręczny | `[WYNIK]` |
| WN3 audytowalność | test 4.3.2, przegląd dziennika audytu | `[WYNIK]` |
| WN4 odporność | test 4.3.3 (c), restart API | `[WYNIK]` |
| WN5 ochrona przed nadużyciem | limity 429, test idempotencji | `[WYNIK]` |
| WF1–WF15 | scenariusz ręczny | `[WYNIK]` |

*Tabela 4.3. Ocena spełnienia wymagań (do uzupełnienia wynikami).*

## 4.6. Zidentyfikowane ograniczenia i kierunki rozwoju

Analiza kodu i środowiska wykazała ograniczenia, które w pracy warto przedstawić jako świadomą ocenę własnego rozwiązania. Część z nich opisano w formie „problem → konsekwencja → proponowane rozwiązanie".

### 4.6.1. Odporność usług w tle

Usługa wygaszania rezerwacji sklepu przetwarza zamówienia w pętli, a błąd przy jednym z nich (np. wykryta niespójność rezerwacji) przerywa przetwarzanie całej partii i powtarza się przy każdym kolejnym przebiegu. Pojedyncze „zatrute" zamówienie może zatem zablokować zwalnianie rezerwacji pozostałych. Podobny wzorzec dotyczy przetwarzania skrzynki nadawczej: nieznany typ wiadomości lub uszkodzony ładunek zatrzymuje całą kolejkę, nie ma także kolejki martwych wiadomości (*dead-letter*) ani czyszczenia przetworzonych wpisów. **Rozwiązanie:** obsługa wyjątków dla pojedynczego elementu (z licznikiem prób i oznaczeniem wiadomości jako wadliwej), okresowe usuwanie przetworzonych wpisów, blokada rozproszona przy wielu instancjach.

### 4.6.2. Model rezerwacji zamówień sklepu

Zamówienie złożone w sklepie nie rezerwuje towaru: rezerwacja powstaje dopiero przy przyjęciu przez magazyn, a termin ważności wynosi 24 godziny od złożenia. Użytkownik anonimowy może więc generować zamówienia bez żadnego skutku dla stanu, co zaśmieca pulę. **Rozwiązanie:** wymagane potwierdzenie adresu e-mail, zabezpieczenie typu CAPTCHA, krótszy termin ważności zamówień niepotwierdzonych lub rezerwacja wstępna.

### 4.6.3. Bezpieczeństwo wdrożenia

- Serwer nie ustawia nagłówków `Strict-Transport-Security`, `X-Content-Type-Options`, `Content-Security-Policy` i `X-Frame-Options`, a nagłówek `X-Powered-By` ujawnia technologię. Panel dostępny przez HTTP nie jest przekierowywany na HTTPS.
- Token JWT przechowywany w `localStorage` jest narażony na kradzież w razie podatności XSS; brak mechanizmu odświeżania tokenu.
- Przy logowaniu nieistniejącego użytkownika nie jest liczony skrót hasła, więc czas odpowiedzi może zdradzać istnienie konta; brak blokady konta po serii nieudanych prób (jest tylko limit na adres IP).
- Liczba iteracji PBKDF2 (100 tys.) jest niższa od aktualnych zaleceń dla SHA-512 [15]; brak ponownego haszowania przy logowaniu.
- Dane klientów sklepu przechowywane są jawnie i bez polityki retencji, co wymagałoby uzupełnienia w kontekście RODO.

**Rozwiązanie:** nagłówki bezpieczeństwa i przekierowanie HTTPS na poziomie IIS, ciasteczko `HttpOnly` z tokenem odświeżającym, wyrównanie czasu odpowiedzi logowania (obliczenie skrótu także dla nieistniejącego użytkownika), blokada czasowa konta, zwiększenie liczby iteracji z ponownym haszowaniem przy kolejnym logowaniu.

### 4.6.4. Wydajność

Poziom `SERIALIZABLE` dla każdej komendy i zapisywanie zmian po każdej operacji repozytorium zwiększają liczbę zapytań oraz zakres blokad. Kilka miejsc wykonuje zapytania w pętli (pobieranie produktu i jednostki dla każdej pozycji dokumentu) lub ładuje całe tabele do pamięci (lokalizacje, stany produktu ze wszystkich magazynów). Autoryzacja każdego żądania wykonuje co najmniej dwa zapytania do bazy. **Rozwiązanie:** poziom `READ COMMITTED` z blokadami jawnymi w miejscach krytycznych, grupowanie zapisów w jednej jednostce pracy, pobieranie danych jednym zapytaniem, krótkotrwała pamięć podręczna uprawnień.

### 4.6.5. Spójność modelu

Istnieją dwa niezależne mechanizmy rezerwacji (wysyłki i sklep) o zbliżonej logice, a sprzedaż ze sklepu jest zapisywana w księdze jako ruch typu „wydanie z przesunięcia", ponieważ brak odrębnego typu. Uprawnienie akceptacji wysyłek obsługuje także pakowanie sklepu i statystyki, a podgląd dziennika audytu powiązano z uprawnieniem zarządzania rolami. **Rozwiązanie:** wspólna abstrakcja rezerwacji, dodatkowe typy ruchów, rozdzielenie uprawnień.

### 4.6.6. Numeracja dokumentów

Prefiks numeru pochodzi z nazwy magazynu, więc zmiana nazwy lub dodanie magazynu o takiej samej nazwie zmienia prefiks nowych numerów. Rok liczony jest w UTC, więc dokument wystawiony po 23:00 czasu polskiego w sylwestra otrzyma numer z nowym rokiem. **Rozwiązanie:** stały symbol oddziału (niezależny od nazwy) i strefa czasowa Europe/Warsaw przy wyznaczaniu roku.

### 4.6.7. Pozostałe kierunki rozwoju

Integracja z przewoźnikami (etykiety, śledzenie), obsługa płatności w sklepie, skanery kodów, powiadomienia (e-mail) o statusie zamówienia i alertach stanów, prognozowanie zapotrzebowania na podstawie historii sprzedaży oraz skalowanie poziome (kilka instancji API ze wspólną kolejką skrzynki nadawczej).

## 4.7. Podsumowanie rozdziału

Opisano środowisko wdrożenia i zaproponowano trójpoziomową strategię testów z naciskiem na weryfikację współbieżnej rezerwacji i spójności księgi ruchów. Zidentyfikowano ograniczenia rozwiązania (odporność usług w tle, model rezerwacji sklepu, wzmocnienie zabezpieczeń, wydajność, spójność modelu, numeracja) wraz z propozycjami usunięcia. Ich przedstawienie wprost świadczy o krytycznej ocenie rozwiązania.
# Podsumowanie i wnioski

W pracy zaprojektowano, zaimplementowano i wdrożono aplikację sieciową symulującą działanie sieci magazynów. Cel główny osiągnięto w zakresie funkcjonalnym: powstał system, w którym oddziały współdzielą katalog towarów, prowadzą własne stany i dokumenty, wymieniają towar w kontrolowanym procesie wysyłki oraz realizują zamówienia ze sklepu internetowego. Cele szczegółowe zrealizowano, przy czym weryfikację automatyczną (cel 5) opisano jako zestaw testów do wykonania `[UZUPEŁNIJ po wykonaniu testów]`.

Zamodelowano dziedzinę magazynową z rozróżnieniem ilości całkowitej, zarezerwowanej i dostępnej oraz procesów odwzorowanych automatami stanów. Spójność danych zapewniono wielowarstwowo: ograniczeniami bazy danych, transakcjami o poziomie izolacji `SERIALIZABLE`, jawnymi blokadami w miejscach krytycznych oraz optymistyczną kontrolą współbieżności. Bezpieczeństwo oparto na tokenach z wersją bezpieczeństwa, uprawnieniach sprawdzanych w bazie przy każdym żądaniu i zakresie magazynowym egzekwowanym po stronie serwera. Śledzenie zmian zapewniają księga ruchów, dziennik audytu i osobna baza historii zasilana wzorcem transakcyjnej skrzynki nadawczej, odporna na chwilowe awarie.

Do najważniejszych wniosków należą:

1. **Spójność wymaga obrony na kilku poziomach.** Sama logika aplikacji nie wystarcza: ograniczenia bazy danych stanowią ostatnią barierę, a blokady jawne i tokeny wersji chronią przed anomaliami współbieżności.
2. **Podział na dwie bazy wymaga świadomej strategii.** Skrzynka nadawcza pozwala uniknąć transakcji rozproszonych, ale oznacza spójność ostateczną i gwarancję dostarczenia co najmniej raz, a zatem idempotentny odbiorca.
3. **Tokeny bezstanowe da się pogodzić z szybkim unieważnianiem uprawnień.** Wersja bezpieczeństwa oraz sprawdzanie uprawnień w bazie dają natychmiastowy efekt zmian, za cenę zapytania na żądanie.
4. **Wysokie gwarancje kosztują wydajność.** Poziom `SERIALIZABLE` upraszcza rozumowanie o poprawności, ale ogranicza przepustowość; kompromis wymaga pomiarów, a nie przeczuć.
5. **Samoocena jest elementem inżynierii.** Przegląd własnego rozwiązania ujawnił ograniczenia (usługi w tle, model rezerwacji sklepu, nagłówki bezpieczeństwa, wydajność) i wskazał konkretne kierunki poprawy.

Główne ograniczenia pracy to uproszczenia świadomie przyjęte w symulacji (brak płatności, brak integracji z przewoźnikami) oraz konieczność rozbudowania zestawu testów automatycznych. Kierunki dalszego rozwoju przedstawiono w punkcie 4.6.

# Bibliografia

> **Uwaga dla autora.** Pozycje podano w formie roboczej na podstawie powszechnie znanych źródeł. Przed oddaniem pracy zweryfikuj każdą (wydawcę, rok, wydanie, adres i datę dostępu) oraz dopasuj do wzoru uczelni. Dodaj własne pozycje, z których faktycznie korzystałeś.

[1] Bowersox D. J., Closs D. J., Cooper M. B.: *Supply Chain Logistics Management*. McGraw-Hill. (pozycja ogólna o logistyce i zapasach)

[2] Richards G.: *Warehouse Management: A Complete Guide to Improving Efficiency and Minimizing Costs in the Modern Warehouse*. Kogan Page. (pozycja o systemach WMS)

[3] Martin R. C.: *Czysta architektura. Struktura i design oprogramowania*. Helion. (architektura warstwowa i odwrócenie zależności)

[4] Young G.: *CQRS Documents*; oraz Fowler M.: *CQRS*, martinfowler.com. (rozdzielenie poleceń i zapytań)

[5] Richardson C.: *Microservices Patterns*. Manning. (wzorzec Transactional Outbox)

[6] Fowler M.: *Patterns of Enterprise Application Architecture*. Addison-Wesley. (optymistyczna blokada offline)

[7] Ustawa z dnia 29 września 1994 r. o rachunkowości (Dz.U. z późn. zm.), przepisy o dowodach księgowych i ewidencji zapasów.

[8] Kleppmann M.: *Designing Data-Intensive Applications*. O'Reilly. (rozdział o transakcjach i poziomach izolacji)

[9] Microsoft: *ASP.NET Core documentation*, learn.microsoft.com. (uwierzytelnianie, autoryzacja, rate limiting)

[10] Microsoft: *Entity Framework Core documentation*, learn.microsoft.com. (współbieżność, strategie ponawiania)

[11] Angular Team: *Angular documentation*, angular.dev. (komponenty, sygnały, routing)

[12] OWASP: *Cross-Site Request Forgery Prevention Cheat Sheet*, cheatsheetseries.owasp.org.

[13] Kaliski B.: *PKCS #5: Password-Based Cryptography Specification Version 2.0*, RFC 2898; oraz RFC 8018.

[14] Jones M., Bradley J., Sakimura N.: *JSON Web Token (JWT)*, RFC 7519, IETF.

[15] OWASP: *Password Storage Cheat Sheet*, cheatsheetseries.owasp.org.

# Spis rysunków

Rys. 2.1. Schemat ogólny systemu
Rys. 2.2. Projekty rozwiązania serwerowego
Rys. 2.3. Fragment modelu danych: stan magazynowy
Rys. 2.4. Automat stanów wysyłki
Rys. 2.5. Automat stanów zamówienia ze sklepu
Rys. 2.6. Przepływ zdarzeń historii przez skrzynkę nadawczą

*(Dla ostatecznej wersji zastąp schematy tekstowe diagramami graficznymi i dodaj zrzuty ekranu panelu: logowanie, dashboard, stany, wysyłka, pakowanie, sklep.)*

# Spis tabel

Tab. 1.1. Porównanie grup rozwiązań
Tab. 1.2. Wymagania funkcjonalne
Tab. 1.3. Wymagania niefunkcjonalne
Tab. 2.1. Encje bazy głównej
Tab. 2.2. Przejścia wysyłki i ich skutki
Tab. 2.3. Macierz uprawnień ról wbudowanych
Tab. 3.1. Mapowanie wyjątków na kody odpowiedzi
Tab. 4.1. Wybrane przypadki negatywne scenariusza kontrolnego
Tab. 4.2. Profile testu obciążeniowego
Tab. 4.3. Ocena spełnienia wymagań
