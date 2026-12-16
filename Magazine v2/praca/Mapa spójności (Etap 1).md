# Mapa Spójności: Etap 1 audytu

## Decyzje autora (8.12.2026)

- N1: tytuł zostaje bez zmian; rozbieżność niwelowana definicją „magazynu wielooddziałowego” we Wstępie.
- N6: wariant B, luka praktyczna (między arkuszem kalkulacyjnym a ERP/WMS); wątek dydaktyczny usunąć z p. 1.4.
- N5: punktu z weryfikacją nie dopisujemy; N4 i N8 formułować bez sugerowania przeprowadzonych testów.
- Etap 2: poprawki bezpośrednio w `Praca inżynierska.docx`, kolejność od Wstępu.

## Postęp Etapu 2

- Wstęp: zrobione (N1, N2, N3, N6, N11, N12, N15 dla API, PW/RW/MM/KOR/INV; N31 jako tag).
- Rozdział 1: zrobione (N6 w p. 1.4, N13, N14 z nowym WF9, N15 dla JPK_MAG/PZ/WZ/RW/MM/REQ/GUS, N16 hub definiowany w 1.5, N32, N38: nowe tytuły rozdz. 1 i p. 1.1; w Tabeli 1 „przychód wewnętrzny” → „przyjęcie wewnętrzne”; usunięte 3 ręczne podziały stron; spis treści odświeżony, rozdz. 1 krótszy o stronę).
- 11.12.2026, cała praca: uproszczenie języka (krótsze zdania, jeden wątek w akapicie, bez zmian faktów i cytowań). Wstęp napisany od nowa: cele szczegółowe jako osobne punkty bez identyfikatorów WF/WN, odesłanie do Tabeli 2. Przy okazji N22 („obszary funkcjonalne”), N23 („kontener stanu (store)”), N24 (definicja kartotek), N28 („HTTP” przed kodami), N30 (README.md), identyfikatory kodu czcionką Courier New. Usunięte wymuszone podziały stron w tekście, przed punktami i przed rysunkami (praca ma teraz 34 strony zamiast 40); spis treści odświeżony. Kopia: `kopie/Praca inżynierska przed uproszczeniem języka.docx`.
- 12.12.2026: ograniczenie źródeł z 40 do 21 na prośbę autora. Usunięte (stara numeracja): [4] ustawa o rachunkowości, [6] Konecka, [8] Garstka, [9] Dyczkowska, [10] GUS, [12] Cudziło, [14] KRI, [16], [18], [21], [25], [27], [28], [30], [33], [35], [38], [39], [40]. Zdania oparte wyłącznie na tych źródłach usunięto albo zostawiono jako opis własnej implementacji; powtórzone przypisy do jednego źródła w akapicie połączono. Bibliografia i przypisy przenumerowane, więc numery źródeł w tej mapie (N34–N37 i tabele) odnoszą się do starej numeracji. Kopia: `kopie/Praca inżynierska przed ograniczeniem źródeł.docx`.
- 12.12.2026: rozdz. 2–4 odchudzone na prośbę autora: usunięte liczby i nazwy klas zbędne do zrozumienia mechanizmu (3.2, 3.5, 3.6, 3.7), „odstępstwa” opisane jako uproszczenia, w rozdz. 2 zostało 5 dosłownych komunikatów (N33). Autor skreślił we Wstępie zdanie o załączniku z kodem (N31) oraz akapity o zakresie i metodzie. Praca ma ok. 32 strony. Kopia: `kopie/Praca inżynierska przed odchudzeniem rozdz. 2–4.docx`.
- 12.12.2026: dopisane powody decyzji podane przez autora (3.1 znane środowisko, 3.4 osobna baza historii, 3.5 wspólna blokada). Dostosowanie do szablonu INT UKEN (plik z 02.2025): odwołania bez numerów stron `[n]`, pogrubiony cel pracy, krótszy opis struktury we Wstępie, podpisy ze źródłem w nawiasie kwadratowym, dodane „Spis rysunków” i „Spis tabel” (zakładki MagFig1–7, MagTab1–5, MagAuditSection32–33; numery stron wpisywane tak jak w spisie treści). Kopia: `kopie/Praca inżynierska przed dostosowaniem do szablonu INT.docx`.
- 12.12.2026: podpisy tabel zostają nad tabelami (decyzja autora), bez wymuszonego łamania strony. Dodane dwa schematy z Wikimedia Commons: Rysunek 1 (sieć z hubem, p. 1.5, źródło [22], CC BY-SA 4.0) i Rysunek 8 (konflikt współbieżności optymistycznej, p. 3.5, źródło [23], CC BY-SA 3.0); dotychczasowe rysunki 1–6 mają numery 2–7, a 7 ma numer 9. Zdjęcia poglądowe (hala, terminal) autor odrzucił. Praca ma 35 stron. Kopia: `kopie/Praca inżynierska przed dodaniem schematów.docx`.
- 13.12.2026: źródło [10] (artykuł Kalinowska, Pańczyk) zastąpione oficjalną dokumentacją Angulara (angular.dev/overview, sprawdzona 13.12); zdanie w 3.1 dopasowane do tego, co mówi strona. Dopisana książka [24] Gubała, Popielas (wyd. 2, ILiM 2005) z ogólnym odesłaniem w 1.1; treści książki nie sprawdzono, więc nie przypisano jej żadnego konkretnego twierdzenia. Źródła [5] nie zamieniono: nie udało się zweryfikować internetowego odpowiednika (ustawa o rachunkowości, art. 27).
- 13.12.2026 (po porównaniu z innymi pracami): rozdział 4 przepisany z pozycji autora wdrożenia (6 akapitów; w 4.1 żółty znacznik do uzupełnienia o ustawieniach puli aplikacji); w rozdziale 2 osiem akapitów bez ścieżek klikania i cytowanych komunikatów; Rysunki 1 i 8 zastąpione własnymi (`rysunki/1-5-siec-hub.png`, `rysunki/3-5-konflikt-wersji.png`, skrypt `rysunki/rysuj_nowe.py`), pozycje Wikimedia usunięte z bibliografii; Gubała i Popielas cytowani w 1.3 przy inwentaryzacji (decyzja autora, treść książki do potwierdzenia przez autora); źródła przenumerowane w kolejności pierwszego cytowania (22 pozycje); z pozycji o Angularze usunięte „v22”; z 3.1 usunięty odsyłacz do p. 1.5; w podsumowaniu cztery wnioski i odpowiedź na wszystkie cele. Kopia sprzed zmian: `kopie/Praca inżynierska przed poprawkami po porównaniu.docx`.
- 16.12.2026 (przed oddaniem): N17 („Akceptacja wysyłki może uzupełnić…”), N18 (tytuł 2.6 „Zamówienia zewnętrzne”, także w spisie treści i podsumowaniu), N19 („W zamówieniu zewnętrznym”); w rozdziale 2 „serwer” i „system” jako podmiot operacji zamienione na „API” (16 miejsc); w 4.3 dwa zdania brzmiące jak niedokończone przepisane na opis ograniczenia. Numery stron w spisach sprawdzone w Wordzie, bez zmian (35 stron). Nie zmieniano opisu serwera w 4.1 i 4.3 (nginx, HTTP/2, przekierowanie HTTP, data certyfikatu): czeka na decyzję autora. Kopia: `kopie/Praca inżynierska przed poprawkami przed oddaniem.docx`.
- 16.12.2026 (odchudzenie na prośbę autora, „bez lania wody”): usunięte powtórzenia i zdania bez treści w 31 miejscach (ok. 550 słów): powtórzony opis arkusza i studium przypadku [4] w 1.4, powtórzone reguły numeracji (1.2), lokalizacji przyjęć (1.5, 2.6), terminów 24 h (1.5), wspólnego katalogu (2.1, 2.2), wyliczenia kolumn, kafelków, zdarzeń i pól wydruku (2.6, 2.8, 2.9), powtórzenia o dwóch bazach, skrzynce nadawczej i migracjach (3.2, 3.4, 3.5), dwa akapity podsumowania powtarzające opis aplikacji. W 1.3 wypadło zdanie z [1] o skutkach złego dopasowania zapasu (to samo jest we Wstępie). W 2.5 poprawione zdanie „a API samo dobiera magazyn źródłowy”. Kolejność źródeł bez zmian. Numery stron sprawdzone w Wordzie, bez zmian (35 stron). Nowej kopii nie tworzono.
- 16.12.2026 (trzy sub-agenty i agent kontrolny, na prośbę autora): 44 poprawki w treści. Zgodność z kodem: dostęp do magazynu źródłowego lub docelowego przy operacjach na wysyłce (2.1), przedrostek numeru tylko z części nazwy przed myślnikiem ze spacjami (2.4), atrybut HasPermission także na całym kontrolerze (3.6). Logika: Tabela 2 (WF1 → 2.1, 3.6; WF2 → 2.2, 2.6), uzasadnienie jednej blokady (3.5) i tokenu w nagłówku (3.6), cel 6 rozliczony w Podsumowaniu, brak przekierowania HTTP dopisany do ograniczeń. Opis wdrożenia w 4.1 i 4.3 zaktualizowany do obserwacji z 16.12.2026 (HTTP/1.1, nagłówki Server: nginx i X-Powered-By: ASP.NET, certyfikat do 11.03.2027, HTTP 200 bez przekierowania w panelu i API); w 4.1 żółty znacznik [BRAK DANYCH] o roli nginx do uzupełnienia przez autora. Dalsze skróty w ok. 25 miejscach. Odrzucone: zmiana 220 000 na 210 000 iteracji (strona OWASP podaje 220 000) i nazwa ograniczenia CK_Inventory_QuantityValues w 3.5. Praca ma 34 strony, spisy odświeżone.
- 16.12.2026 (cztery sub-agenty: opisy kodu, logika, lanie wody, uproszczenie opisów kodu): 59 zmienionych akapitów. Identyfikatory w Courier New (`RowVersion`, `[HasPermission]`, `DatabaseInitializer`, nagłówki HTTP), dopisany limit żądań liczony po adresie serwera pośredniczącego (3.6). „Audyt” w 3.3 i Podsumowaniu jako „wpisy dziennika zmian”, „hub” po definicji w 1.5. Usunięte powtórzenia w 1.1, 1.3, 1.4, 2.5–2.7, 3.5 (m.in. definicja zapasu, powtórzony opis rezerwacji i hubu w 1.3), Podsumowanie skrócone. Mechanizmy z rozdz. 2–4 rozpisane na kroki zgodne z kodem (rezerwacja, numeracja z `UPDLOCK`, wybór magazynu źródłowego, `CommandTransactionBehavior`, blokada, skrzynka nadawcza, token i `SecurityVersion`, `[HasPermission]`, interceptory, start API). Objętość 34 strony bez zmian. Lista pułapek i tematów do nauki: `Pułapki i tematy do doszkolenia.md`. Kopia: `kopie/Praca inżynierska przed korektą czterech sub-agentów.docx`.
- 16.12.2026 (pełna weryfikacja zdanie po zdaniu, dwa sub-agenty, 175 twierdzeń zestawionych z kodem): 5 poprawek. 2.7: sklep nie ogranicza ilości w koszyku, tylko ją podpowiada. 3.3: zdarzenia publikują też kontroler sklepu i usługa wygaszająca. 3.5: dokładna lista operacji zakładających blokadę (bez pakowania wysyłki i przekazania przewoźnikowi). 3.8: listy do 500 pozycji bez podziału na strony w panelu; pulpit korzysta z modeli tylko zamówień zewnętrznych. Układ: pozycja [22] i spisy na jednej stronie, razem 33 strony. Opis wdrożenia w 4.1 i 4.3 potwierdzony odczytem z serwera tego samego dnia.
- 16.12.2026 (komentarze autora w Wordzie): Wstęp przepisany od konkretnej sytuacji firmy z kilkoma magazynami, 1.1 uzupełnione o przykład liczbowy rezerwacji i alertu. Komentarze oznaczone jako rozwiązane. Usunięto z pliku wymuszanie aktualizacji pól przy otwarciu, które zamieniało numery stron w spisach na 1. Punkt 1.5 zaczyna się teraz na s. 8.
- 16.12.2026 (dopasowanie do JPK_MAG, decyzja autora: tylko dokumenty, bez wyceny i eksportu): w aplikacji przyjęcie wewnętrzne ma kod PZ (było PW), zmiana lokalizacji w magazynie kod ZL (było MM), wysyłka między magazynami numer MM (było WZ), prośba nadal REQ; etykiety ruchów: „Przyjęcie wewnętrzne (PZ)”, „Przyjęcie zewnętrzne (PZ)”, „Wydanie zewnętrzne (WZ)”, „Wydanie międzymagazynowe (MM)”, „Przyjęcie międzymagazynowe (MM)”, „Zmiana lokalizacji (ZL): wydanie/przyjęcie”. W pracy zmienione: cel 3, 1.2 z Tabelą 1, Tabela 2, 2.3, 2.4 z Tabelą 4, Tabela 5, 2.5, 2.6, 2.7, 2.9. Praca ma 34 strony. Zrzuty ekranu nie były wymieniane.
- Ustalona konwencja: „magazyn” w opisie aplikacji (rozdz. 2–4), „oddział” zamiennie w części dziedzinowej; „API” zamiast „serwer” jako podmiot operacji; „zaksięgowanie” dla dokumentów wewnętrznych, „akceptacja” dla wysyłek i ZZ.

Podstawa: plik `Praca inżynierska.docx` (stan z 8.12.2026), cały tekst: strona tytułowa, spis treści, Wstęp, rozdziały 1–4, Podsumowanie, Bibliografia, 5 tabel, 7 rysunków.
Dodatkowo porównałem liczby i parametry z tekstu z kodem w repozytorium, a jedną wartość (OWASP) ze źródłem.

---

## 0. Wynik weryfikacji faktów (tekst kontra kod)

Wierność techniczna jest bardzo wysoka. Zgodne z kodem są:

| Twierdzenie w pracy | Miejsce | Wynik |
|---|---|---|
| 17 uprawnień zapisanych w bazie, Administrator przechodzi także dla kodów spoza listy | 2.1 | zgodne (17 wpisów w `PermissionConfiguration`, 18. kod `roles.manage` tylko w kodzie) |
| AppDbContext: 25 zbiorów encji, HistoryDbContext: 2 | 3.2 | zgodne |
| 14 z 207 plików warstwy aplikacji importuje EF Core, `CurrentUser` używa `IHttpContextAccessor` | 3.2 | zgodne |
| StorefrontController: 740 wierszy, 17 pozostałych kontrolerów używa `ISender` | 3.2 | zgodne |
| 9 klas w `EventListeners` | 3.3 | zgodne |
| blokadę zakłada 10 handlerów, 6 akcji sklepu i usługa wygaszania | 3.5 | zgodne |
| `sp_getapplock`: Exclusive, Transaction, 10 s, błąd 51001, SERIALIZABLE, `EnableRetryOnFailure` w obu kontekstach | 3.5 | zgodne |
| outbox: 100 wiadomości, przerwa 2 s; wygaszanie: przerwa 15 s; terminy 24 h | 2.7, 3.5 | zgodne |
| PBKDF2-HMAC-SHA512, 100 000 iteracji, sól 16 B, klucz 32 B, `FixedTimeEquals` | 3.6 | zgodne |
| OWASP: 220 000 iteracji dla PBKDF2-HMAC-SHA512, przeliczanie skrótu przy logowaniu | 3.6 | zgodne ze źródłem [36] |
| JWT: HMAC-SHA256, 60 min, zakres 1–1440, tolerancja 1 min | 3.6 | zgodne |
| limity: 10, 20, 120 na minutę; walidacja: 100 elementów, głębokość 8 | 3.6 | zgodne |
| listy przycinane do 500, alerty do 50, przedrostek `MAG` | 2.4, 2.8, 3.8 | zgodne |
| Angular 21, ng-apexcharts 3.2.0 | 3.1 | zgodne z `package.json` (zapis `^3.2.0` oznacza „3.2.0 lub nowsza 3.x”) |

Nie wykryłem w tekście twierdzeń sprzecznych z kodem. Problemy pracy są strukturalne i redakcyjne, nie merytoryczne.

---

## 1. Spójność pionowa (kręgosłup pracy)

### 1.1. Tytuł a cel

- **Tytuł:** „Projekt i implementacja magazynu wielooddziałowego”.
- **Cel (Wstęp):** „opracowanie aplikacji internetowej do obsługi stanów i przepływu towarów w sieci magazynów”.
- **Rozbieżność 1.** Tytuł mówi o projekcie *magazynu*, czyli obiektu fizycznego, a praca projektuje *aplikację*.
- **Rozbieżność 2.** W p. 1.1 przyjęto, że oddział to pojedynczy magazyn. Przy tej definicji „magazyn wielooddziałowy” oznaczałby magazyn złożony z magazynów, a w całej pracy mowa o *sieci magazynów (oddziałów)*.
- **Cele szczegółowe.** Praca ich nie wyodrębnia. Cel główny ma jedno zdanie rozwinięcia. Zakres funkcjonalny (WF1–WF8) i jakościowy (WN1–WN6) pojawia się dopiero w Tabeli 2 w p. 1.5. Brak celów szczegółowych utrudnia ocenę, czy cel osiągnięto.
- **Przedmiot projektu** (Wstęp, akapit 4) jest węższy niż cel: obejmuje tylko „model rezerwacji i obiegu wysyłek oraz reguły przydzielania zamówień”. Pomija dokumenty wewnętrzne, zamówienia zewnętrzne i kontrolę dostępu, które cel i rozdział 2 obejmują.

### 1.2. Przegląd literatury a wybór metod, narzędzi i architektury

| Element | Uzasadnienie w literaturze | Ocena |
|---|---|---|
| Model ilości całkowitej, zarezerwowanej i dostępnej, alerty progowe | [1], [2], [3] | dobrze uzasadnione |
| Dokumenty PZ/WZ/RW/MM i rozbieżności z aplikacją | [5] | bardzo dobrze, różnice opisano uczciwie |
| Problemy sieci oddziałów (efekt byczego bicza, rozbieżności, inwentaryzacja) | [6], [7], [8] | dobrze, z zastrzeżeniem przeniesienia wniosków z łańcucha dostaw |
| Luka (p. 1.4): „potrzeba dydaktyczna” | brak źródła; wniosek autora | **słabe ogniwo** (patrz niżej) |
| Hub i magazyny centralne | [12] | wystarczające |
| RBAC i najmniejsze uprawnienia | [13], [14] | dobrze |
| ASP.NET Core, EF Core, SQL Server, Angular (p. 3.1) | dokumentacja [15]–[17], [18], [19] | **brak porównania z alternatywami** |
| CQRS, mediator, repozytorium, outbox, zdarzenia | [20]–[26] (prawie wyłącznie Microsoft Learn) | poprawne, ale [26] dotyczy Cosmos DB, a projekt używa SQL Server |

**Luka dydaktyczna.** Punkt 1.4 kończy się stwierdzeniem, że projekt odpowiada na *potrzebę dydaktyczną*: możliwość prześledzenia reguły od panelu przez serwer do bazy. Ten wątek nie pojawia się ani we Wstępie (cel, motywacja), ani w Podsumowaniu. Na kierunku ETI to argument mocny, ale dziś jest „zawieszony”. Trzeba go albo wprowadzić do celu i wniosków, albo przeformułować lukę na praktyczną: zakres funkcji między arkuszem a ERP/WMS dla małej sieci.

**Wybór technologii.** Punkt 3.1 uzasadnia wybór cechami wybranych narzędzi, ale nie porównuje alternatyw, np. React czy PostgreSQL. Źródło [19] jest właśnie porównaniem Angulara i Reacta, a mimo to tekst nie korzysta z niego w tym celu. Zdanie „Jednolity stos ogranicza liczbę narzędzi” stoi tuż po wyliczeniu trzech języków (C#, TypeScript, JavaScript), co brzmi sprzecznie.

### 1.3. Czy implementacja realizuje cele ze Wstępu

| Element celu (Wstęp) | Realizacja | Status |
|---|---|---|
| rezerwacje | 2.3, 3.4, 3.5 | ✓ |
| dokumenty magazynowe | 1.2, 2.4 | ✓ |
| wysyłki | 2.5 | ✓ |
| realizacja zamówień ze sklepu | 2.7 | ✓ |
| kontrola dostępu do danych oddziałów | 2.1, 3.6 | ✓ |
| zamówienia zewnętrzne | 2.6 | ✓, ale **nie ma ich w celu** (tylko w Tabeli 2 jako WF6) |
| pulpit, alerty, audyt, wydruki | 2.8, 2.9 | ✓, ale **nie ma ich w celu** |

Wszystkie wymagania z Tabeli 2 mają opis realizacji. Wyjątek: przy WN5 (komunikaty) wskazano p. 3.7, a ten punkt nie omawia komunikatów. Komunikaty są cytowane w rozdziale 2.

### 1.4. Czy badania i testy weryfikują cel

**Najpoważniejsza luka pracy.** Praca nie zawiera rozdziału ani punktu z weryfikacją, czyli testami lub sprawdzeniem wymagań.

- Metodyka we Wstępie („analiza, wymagania, projekt, implementacja, wdrożenie”) nie przewiduje etapu weryfikacji.
- Wymaganie WN1 („spójność stanów przy równoczesnej pracy wielu użytkowników”) jest kluczowe dla pracy (Wstęp, akapit 4), ale uzasadniono je wyłącznie opisem mechanizmu (p. 3.5). Nie ma testu współbieżnego ani pomiaru.
- Repozytorium nie zawiera testów automatycznych. W katalogu projektu jest plik `test.md` ze scenariuszem ręcznego testu QA („od deski do deski”). Praca o nim nie wspomina, a wyniki jego wykonania nie są znane.
- Rozdział 4 to wdrożenie i obserwacje nagłówków HTTP, a nie weryfikacja funkcji.

### 1.5. Czy wnioski wynikają z wyników

| Wniosek (Podsumowanie) | Oparcie w tekście | Ocena |
|---|---|---|
| „Cel pracy został osiągnięty” | opis funkcji w rozdz. 2 | **niewystarczające**: brak weryfikacji (1.4) |
| Wniosek 1: wspólna blokada upraszcza szeregowanie kosztem równoległości | 3.5, 3.8 | logicznie poprawny, ale koszt nie jest zmierzony; trzeba to zaznaczyć jako wniosek z analizy |
| Dołączone do wniosku 1 zdanie o sklepie („złożenie nie gwarantuje dostępności”) | 2.7 | to odrębna obserwacja, nie część wniosku 1 |
| Wniosek 2: zachowania potoku skupiają transakcje i audyt | 3.3, 3.5 | to opis rozwiązania, nie wniosek |
| Wniosek 3: zakres danych musi rozstrzygać serwer | 2.1, 3.6 | zasada projektowa przyjęta z góry, nie wynik |
| Kierunki rozwoju: zawężenie blokady, obsługa wiadomości outbox | 3.5, 3.8 | ✓, ale Podsumowanie pomija część ograniczeń z 3.8 (limit 500 pozycji, czyszczenie outboxa, hub tylko w kodzie, zależności modułu pulpitu) |
| Brak powrotu do „luki dydaktycznej” z p. 1.4 | | **brak domknięcia** |

---

## 2. Spójność terminologiczna i formalna

### 2.1. Słownik pojęć: miejsca z różnym nazewnictwem tego samego obiektu

| Pojęcie | Warianty w tekście | Proponowany termin wiodący |
|---|---|---|
| tworzony system | aplikacja, aplikacja magazynowa, przedstawiana aplikacja, system, rozwiązanie, demonstrator (tylko 1.4), projekt | **aplikacja** (lub „aplikacja magazynowa” przy pierwszym użyciu w rozdziale); „system” tylko dla ERP/WMS ogólnie |
| serwer | API, serwer, serwer aplikacji, API w technologii ASP.NET Core | **API** dla komponentu, **serwer** tylko w znaczeniu „po stronie serwera” |
| jednostka sieci | magazyn, oddział, jednostka (1.3), ogniwo (1.3, w znaczeniu łańcucha dostaw) | **magazyn** w opisie aplikacji, **oddział** w części biznesowej; usunąć „jednostka” w znaczeniu oddziału |
| zakup od dostawcy | zamówienie zewnętrzne, zamówienie do dostawcy (tytuł 2.6), zamówienie u dostawców, „zwykłe zamówienie do dostawcy” (2.8) | **zamówienie zewnętrzne (ZZ)**; tytuł 2.6: „Zamówienia zewnętrzne” |
| zamówienie klienta | zamówienie ze sklepu, zamówienie sklepowe, zamówienie w sklepie | **zamówienie ze sklepu (SW)** |
| akceptacja wysyłki | akceptacja (2.5, Tab. 5), zatwierdzenie (2.3: „Zatwierdzenie może uzupełnić wcześniejszą rezerwację częściową”) | **akceptacja**; „zatwierdzenie” rezerwować dla dokumentów i transakcji |
| zapis dokumentu wewnętrznego | zatwierdzenie, zaksięgowanie, księgowanie | **zaksięgowanie** (zgodne z przyciskiem „Zaksięguj”) |
| rejestr operacji | dziennik zmian (audyt), historia zmian (stanów i wysyłek), na Rys. 5 „historia zmian” | **dziennik zmian (audyt)** dla AuditLog; **historia stanów i wysyłek** dla bazy MagazineHistory; nie używać „historia zmian” w obu znaczeniach |
| osoba obsługująca panel | użytkownik, operator, pracownik, Pracownik (rola), obsługa magazynu | **użytkownik** (ogólnie), **operator** (osoba wykonująca czynność w widoku); **Pracownik** wielką literą tylko jako rola. W Podsumowaniu „Pracownik wykonuje czynności…” jest dwuznaczne |
| komenda | komenda, polecenie (3.3: „polecenia (komendy)”) | **komenda** po jednorazowym objaśnieniu |
| store NgRx | „magazyn stanu (store)”, „Magazyn authStore” (3.7) | **store (kontener stanu)**: w pracy o magazynach słowo „magazyn” w tym znaczeniu myli |
| podział panelu | „moduły funkcjonalne” (3.7, 3.8), a jednocześnie „nie ma klas NgModule” (3.1) | **obszary funkcjonalne (katalogi `features`)** |
| kartoteki | tylko w 3.7, bez definicji | zdefiniować („widoki list słownikowych: produkty, kontrahenci…”) lub zastąpić |
| status wysyłki | polskie nazwy (Tab. 5), angielska nazwa „Approved” (3.3) | dodać polski odpowiednik: „Approved (Zaakceptowana)” |
| kod odpowiedzi | „HTTP 409”, „odpowiedzią 409”, „odpowiedź 400”, „błąd 51001” | **HTTP 409 / HTTP 400** wszędzie |
| uprawnienie | nazwa z panelu („Akceptacja wysyłek”), raz z kodem (`shipments.approve` w 2.7) | nazwa z panelu; kod tylko w rozdz. 3 lub konsekwentnie przy pierwszym użyciu każdego uprawnienia |
| hub | „magazyn przeładunkowy (hub)” definiowany 5 razy (1.3, 1.5, 2.5, 2.6, 3.8) | zdefiniować raz (p. 1.5, przy pierwszym merytorycznym opisie), dalej „hub” |

### 2.2. Skróty bez rozwinięcia przy pierwszym użyciu

| Skrót | Pierwsze użycie | Uwagi |
|---|---|---|
| API | Wstęp, akapit 6 | brak rozwinięcia (Application Programming Interface) |
| SQL | Wstęp („SQL Server” jako nazwa własna) | dopuszczalne jako nazwa produktu; SQL jako język nie występuje |
| JPK_MAG | 1.2 | brak rozwinięcia (Jednolity Plik Kontrolny, struktura magazynowa) |
| PZ, WZ | 1.2 | podano funkcję, nie podano nazwy (przyjęcie zewnętrzne, wydanie zewnętrzne) |
| RW, MM | 1.2, akapit 1 | rozwinięcie RW dopiero w akapicie 2; MM bez rozwinięcia (przesunięcie międzymagazynowe) |
| REQ | 1.2 | brak rozwinięcia (od ang. *request*, prośba) |
| GUS | 1.4 | brak rozwinięcia w tekście (jest tylko w bibliografii) |
| NIP | 2.6 | powszechnie znany; można zostawić |
| REST | 3.1 | brak rozwinięcia |
| HTTP, HTTPS, JSON, HTML | 3.1–3.2 | brak rozwinięcia |
| JWT | 3.2 | brak rozwinięcia (JSON Web Token) |
| SPA | Rys. 5 | brak rozwinięcia, nie występuje w tekście |
| CORS | 3.6 | brak rozwinięcia (Cross-Origin Resource Sharing) |
| PBKDF2, HMAC | 3.6 | brak rozwinięcia |
| OWASP | 3.6 | brak rozwinięcia |
| IIS | 4.1 | brak rozwinięcia (Internet Information Services) |
| TLS | 4.1 | brak rozwinięcia |
| EF Core | 3.1 | rozwinięte pośrednio („Entity Framework Core”), poprawnie |
| WMS, ERP, SKU, RBAC, CQRS, ACID, ERD, FIFO | | rozwinięte poprawnie |

**Propozycja:** dodać po spisie treści **Wykaz skrótów i oznaczeń**. Rozwiązuje to większość pozycji, ale nie zwalnia z rozwinięcia przy pierwszym użyciu w tekście.

### 2.3. Odwołania wewnętrzne

- **Rysunki 1–7:** numeracja ciągła; każdy rysunek przywołany w tekście przed wystąpieniem; podpisy pod rysunkami. ✓
- **Tabele 1–5:** numeracja ciągła; każda przywołana; podpisy nad tabelami. ✓
- **Odwołania do punktów** („p. 2.5”, „p. 3.5” itd., około 45 odwołań): wszystkie wskazują istniejące punkty o zgodnej treści. ✓ Wyjątek: Tabela 2, WN5 → 3.7 (patrz 1.3).
- **Wzory:** brak w pracy, nie dotyczy.
- **Rysunek 5 a tekst:** na rysunku „co 2 s” i „co 15 s”; tekst w 3.2 i 3.5 musi to prostować („to przerwy po zakończeniu przebiegu, a nie stałe okresy”). Poprawić etykiety na rysunkach i usunąć zdania prostujące.
- **Rysunek 7:** to samo („cykl co 2 s”).
- **Rysunek 6 a tekst:** tekst mówi, że rysunek pokazuje powiązanie stanu z „rezerwacjami wysyłek”. Na diagramie `StockReservations` nie ma pola wskazującego wysyłkę; w kodzie powiązanie jest polimorficzne (`SourceType`, `SourceId`). Dodać te pola na diagramie albo zmienić zdanie na „z rezerwacjami (StockReservations)”.
- **Spis treści:** numery stron są wpisane ręcznie. Po redakcji odświeżę je przez zakładki Worda.
- **Brak** spisu rysunków i spisu tabel. Czy są wymagane, zależy od wytycznych instytutu → [DO UZUPEŁNIENIA].

### 2.4. Bibliografia

- **Cytowania bez pozycji w bibliografii:** brak. ✓
- **Pozycje nieużyte w tekście:** brak; wszystkie 40 pozycji jest cytowanych. ✓
- **Kolejność:** zgodna z kolejnością pierwszego cytowania (styl IEEE). ✓
- **Strony w cytowaniach** mieszczą się w zakresach stron artykułów ([2], [3], [6]–[9], [11], [12], [18], [19], [21]). ✓
- **Uwagi:**
  - [13], [36], [38], [39]: brak roku publikacji lub aktualizacji. Dodać „b.r.” albo datę aktualizacji strony, konsekwentnie.
  - [26]: źródło dotyczy Azure Cosmos DB, a projekt stosuje outbox na SQL Server. Zaznaczyć w tekście, że cytowany jest ogólny opis wzorca, albo wskazać ogólniejsze źródło → [DO UZUPEŁNIENIA, jeśli promotor tego wymaga].
  - [18]: artykuł o wydajności zapytań EF w różnych silnikach. Cytowany jest jako źródło ogólnej tezy o zaletach baz relacyjnych (s. 14). Sprawdź ręcznie, czy ta strona zawiera tę tezę.
  - [19]: dotyczy Angular 2 z 2019 r. Autor sam to zaznacza; poprawnie.
  - [1] i [3]: dwa źródła wtórne do tej samej definicji ze *Słownika terminologii logistycznej* (red. M. Fertsch). Jeśli Słownik jest dostępny, lepiej cytować go bezpośrednio → [DO UZUPEŁNIENIA: opis bibliograficzny Słownika].
  - Około 26 z 40 pozycji to dokumentacja internetowa (Microsoft Learn, OWASP, NgRx, Angular). Dla rozdziału 3 to akceptowalne. Recenzent może jednak oczekiwać choć jednej pozycji książkowej lub naukowej dla wzorców architektonicznych → decyzja autora, [DO UZUPEŁNIENIA, jeśli wymagane].
- **Powtórzenie cytowania:** [1, s. 155] (niedobór → utrata sprzedaży, nadmiar → koszt) pojawia się trzy razy z tą samą treścią: Wstęp, akapity 1 i 2, oraz p. 1.3.

---

## 3. Tabela rozbieżności

Numeracja N1, N2… posłuży w Etapie 2 do wskazywania, która poprawka została zastosowana.

| Nr | Rozdział / miejsce | Na czym polega niespójność | Konkretna propozycja poprawki |
|---|---|---|---|
| N1 | Strona tytułowa, tytuł | Tytuł mówi o projekcie „magazynu wielooddziałowego”; praca projektuje aplikację dla sieci magazynów; „wielooddziałowy” kłóci się z definicją oddziału z 1.1 | Np. „Projekt i implementacja aplikacji internetowej do zarządzania siecią magazynów”. Jeśli tytuł jest już zatwierdzony w systemie uczelni, zmiana wymaga zgody promotora → [DO DECYZJI] |
| N2 | Wstęp, cel | Brak celów szczegółowych; cel nie obejmuje zamówień zewnętrznych, pulpitu i alertów, audytu | Dodać 4–6 celów szczegółowych odpowiadających grupom WF i WN z Tabeli 2 (bez nowych treści, tylko przeniesienie zakresu) |
| N3 | Wstęp, „Przedmiotem projektu jest…” | Przedmiot węższy niż cel i zakres | Ujednolicić: przedmiot = aplikacja; mechanizmy rezerwacji i wysyłek wskazać jako *główny problem techniczny* |
| N4 | Wstęp, metodyka | Brak etapu weryfikacji | Dodać „weryfikację funkcji i wymagań” do metodyki, pod warunkiem że powstanie N5 |
| N5 | Brak rozdziału / punktu | Brak weryfikacji wymagań, zwłaszcza WN1 (współbieżność) | Dodać punkt „Weryfikacja” (np. 4.4 lub rozdział 5): tabela scenariuszy przypisanych do WF1–WF8 i WN1–WN6 z wynikiem. Wyniki: [BRAK DANYCH / DO UZUPEŁNIENIA: wyniki wykonania scenariuszy, np. z `test.md`, oraz test równoczesnej rezerwacji ostatnich sztuk przez dwóch użytkowników] |
| N6 | Wstęp i Podsumowanie a p. 1.4 | „Luka dydaktyczna” (1.4) nie ma odzwierciedlenia w celu ani we wnioskach | Wariant A: dopisać we Wstępie motywację dydaktyczną (ETI) i wrócić do niej we wnioskach. Wariant B: przeformułować lukę w 1.4 na praktyczną → [DO DECYZJI] |
| N7 | 3.1 | Brak porównania z alternatywami; „jednolity stos” przy trzech językach | Dodać 2–3 zdania porównania, korzystając z istniejącego [19] (Angular a React). Zdanie o stosie zmienić na „stos jednego dostawcy (Microsoft) dla serwera i bazy”. Uzasadnienie wyboru SQL Server zamiast innej bazy: [DO UZUPEŁNIENIA: rzeczywisty powód wyboru] |
| N8 | Podsumowanie, „Cel pracy został osiągnięty” | Stwierdzenie bez weryfikacji | Po N5 oprzeć się na wynikach; do tego czasu sformułować ostrożniej: „zrealizowano funkcje… (rozdz. 2)” |
| N9 | Podsumowanie, wnioski 1–3 | Wniosek 1 łączy dwie myśli; wniosek 2 jest opisem; wniosek 3 to założenie projektowe | Przeredagować wnioski na: (1) kompromis spójności i równoległości, zaznaczony jako wniosek z analizy, bez pomiaru; (2) rozdzielenie złożenia zamówienia od rezerwacji jako konsekwencja projektowa; (3) koszt i zysk z potoku mediatora wraz ze wskazaniem wyjątku (StorefrontController) |
| N10 | Podsumowanie, ograniczenia | Pomija część ograniczeń z 3.8 | Dopisać jednym zdaniem: limit 500 pozycji, brak czyszczenia outboxa, hub pilnowany tylko w kodzie |
| N11 | Wstęp, akapit 6 | „API … z bazą SQL Server”, a są dwie bazy | „…z dwiema bazami SQL Server (główną i historii)” |
| N12 | Wstęp, akapity 1–2 i p. 1.3 | Trzykrotnie ta sama teza z [1, s. 155] | Zostawić w akapicie 1 Wstępu i w 1.3; z akapitu 2 Wstępu usunąć powtórzenie skutków |
| N13 | Tabela 2, WN5 | Odwołanie do 3.7, który nie omawia komunikatów | Zmienić na „2.1–2.7, 3.7” lub rozdzielić WN5 |
| N14 | Tabela 2, WF8 | Dwa wymagania w jednym wierszu (pulpit oraz dziennik i wydruki) | Rozbić na WF8 (pulpit, alerty, statystyki) i WF9 (dziennik zmian, historia, wydruki) |
| N15 | 1.2–4.1 | Skróty bez rozwinięcia (lista w 2.2) | Rozwinąć przy pierwszym użyciu + Wykaz skrótów |
| N16 | Cała praca | Warianty terminów (tabela 2.1) | Ujednolicić według kolumny „termin wiodący” |
| N17 | 2.3 | „Zatwierdzenie może uzupełnić…” dotyczy akceptacji wysyłki | „Akceptacja wysyłki może uzupełnić…” |
| N18 | 2.6, tytuł | „Zamówienia do dostawców” a w tekście „zamówienie zewnętrzne” | Tytuł: „Zamówienia zewnętrzne” |
| N19 | 2.8 | „W zwykłym zamówieniu do dostawcy” to potocyzm | „W zamówieniu zewnętrznym” |
| N20 | 2.9 i Rys. 5 | „Historia zmian” i „dziennik zmian” w dwóch różnych znaczeniach | Tytuł 2.9: „Dziennik zmian, historia stanów i wysyłek, wydruki”; Rys. 5: „historia stanów i wysyłek” |
| N21 | 3.3 | Angielska nazwa statusu „Approved” | „Approved (Zaakceptowana)” |
| N22 | 3.7, 3.8 | „Moduły funkcjonalne” a brak NgModule (3.1) | „Obszary funkcjonalne (katalogi w `features`)” |
| N23 | 3.7 | „Magazyn stanu (store)”, „Magazyn authStore” myli się z magazynem fizycznym | „Store (kontener stanu) authStore” |
| N24 | 3.7 | „Kartoteki” bez definicji | Zdefiniować przy pierwszym użyciu |
| N25 | 3.2, 3.5 a Rys. 5 i 7 | Etykiety „co 2 s” i „co 15 s”, a tekst prostuje rysunek | Zmienić etykiety na „przerwa 2 s po przebiegu” i „przerwa 15 s po przebiegu”; usunąć zdania prostujące z tekstu |
| N26 | 3.4 a Rys. 6 | Tekst: „rezerwacje wysyłek”; diagram nie pokazuje powiązania ze źródłem | Dodać `SourceType` i `SourceId` do `StockReservations` na rysunku albo zmienić zdanie |
| N27 | Rys. 5 | Skrót SPA nierozwinięty i nieobecny w tekście | Rozwinąć w 3.2 lub usunąć z rysunku |
| N28 | 2.1–3.6 | Kody HTTP raz z „HTTP”, raz bez | Wszędzie „HTTP 400 / 401 / 409 / 429” |
| N29 | 4.1, 4.3 | Obserwacje z 5.12.2026 bez opisu metody i narzędzia | [BRAK DANYCH / DO UZUPEŁNIENIA: narzędzie użyte do obserwacji, np. przeglądarka lub polecenie, i sposób odczytu wersji TLS oraz certyfikatu] |
| N30 | 4.2 | „Instrukcja projektu” bez wskazania, czym jest i gdzie się znajduje | Nazwać ją (plik README.md w repozytorium) i wskazać, czy jest załącznikiem → [DO UZUPEŁNIENIA: forma załączników] |
| N31 | Wstęp („kodu i konfiguracji dołączonych do pracy”) | Brak opisu załączników (nośnik, repozytorium, zawartość) | Dodać „Załączniki” lub akapit na końcu Wstępu → [BRAK DANYCH / DO UZUPEŁNIENIA: forma i zawartość załącznika] |
| N32 | 1.2 (akapit o MM), 2.5 (pierwszy akapit), 2.8 (akapit o progach) | Akapity wielowątkowe (4–6 myśli) | W Etapie 2 podzielić według zasady „jeden akapit, jedna myśl”, bez usuwania treści |
| N33 | Rozdział 2 | Ponad 20 dosłownych komunikatów błędów w cudzysłowach; styl miejscami jak instrukcja obsługi | Zostawić komunikaty, które dowodzą reguły serwera; pozostałe zastąpić opisem reguły. Bez usuwania reguł; do akceptacji autora |
| N34 | Bibliografia [13], [36], [38], [39] | Brak roku lub daty aktualizacji | Dodać „b.r.” konsekwentnie albo datę aktualizacji, jeśli strona ją podaje |
| N35 | 3.5 a [26] | Źródło o Cosmos DB dla implementacji na SQL Server | Doprecyzować w tekście, że cytowany jest ogólny opis wzorca |
| N36 | 3.1 a [18] | Teza ogólna oparta na artykule o wydajności EF | Ręcznie sprawdzić s. 14 w [18] |
| N37 | 1.1 a [1], [3] | Dwa źródła wtórne do jednej definicji | Zostawić jedno albo zacytować Słownik bezpośrednio → [DO UZUPEŁNIENIA] |
| N38 | Tytuł rozdziału 1 | „Problem i wiedza biznesowa”: „biznesowa” jest kalką i nie oddaje treści (normy, dokumenty, literatura) | Np. „Analiza dziedziny i problemu” |
| N39 | Struktura pracy | Brak wykazu skrótów, spisu rysunków i tabel, streszczenia i słów kluczowych, oświadczenia | Sprawdzić wytyczne Instytutu Nauk Technicznych UKEN → [DO UZUPEŁNIENIA wg wytycznych] |
| N40 | Spis treści | Numery stron wpisane ręcznie | Odświeżę po redakcji każdego rozdziału |

---

## 4. Ustalenia stylistyczne na Etap 2

- **Forma czasowników:** bezosobowa (przyjęto, zaprojektowano, aplikacja umożliwia), już dominująca w tekście. W rozdziale 2 czas teraźniejszy dla opisu działania, we Wstępie i Podsumowaniu forma przeszła dla czynności autora.
- **Termin „aplikacja”:** bez „przedstawiana” i „demonstrator”, chyba że wybierzesz wariant A z N6.
- **Etykiety interfejsu:** w cudzysłowie „…”, nazwy klas i plików bez cudzysłowu. Proponuję czcionkę o stałej szerokości dla identyfikatorów kodu, jeśli wytyczne na to pozwalają.
- **Odwołania:** „p. 2.5”, „rozdz. 2”, „Tabela 3”, „Rysunek 5”, jak dotychczas.
- **Nazwa robocza projektu:** w tekście pracy się nie pojawia.
