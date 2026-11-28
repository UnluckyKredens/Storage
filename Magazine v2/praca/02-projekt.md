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
