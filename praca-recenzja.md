# Recenzja pracy inżynierskiej i projektu

Praca: „Projekt i implementacja magazynu wielooddziałowego”, plik `Magazine v2/Praca inżynierska.docx` (stan z 8.12.2026, 18:04).
Data recenzji: 8.12.2026. Numery akapitów [Pn] odnoszą się do wyciągu
`/private/tmp/claude-501/s/525772725118/scratchpad/praca-wyciag.txt`. Szczegółowe wyniki recenzentów A–H są w
`/private/tmp/claude-501/s/525772725118/scratchpad/wyniki/`.

## Ocena ogólna

**Czy praca jest gotowa do oddania promotorowi: jeszcze nie, ale brakuje niewiele.** Nie ma błędów krytycznych.
Treść merytoryczna jest zgodna z kodem, a sprawdzone cytowania zgadzają się ze źródłami łącznie ze stronami.
Wszystkie 40 pozycji bibliografii istnieje i są cytowane po kolei od 1 do 40. Nazwa „Magazine v2” nie występuje
w pliku nigdzie.
Do poprawienia przed oddaniem jest 20 zgłoszeń ważnych w tekście (sekcja 1.1) i pytanie o nazwę kierunku (Q1).
Większość to szybkie poprawki tekstu:
- jedno zdanie o „pomiarze”;
- dwa zdania podsumowania o obserwacji witryn;
- pogrubienia w środku wyrazów;
- brak kursywy w bibliografii;
- nieaktualny Rysunek 3;
- grafika Gartnera ukryta w pakiecie .docx;
- dwa niedopowiedzenia o uprawnieniach i numeracji.

Po tych poprawkach praca nadaje się do oddania. Zgłoszenia drobne poprawią odbiór, ale nie blokują.

**Czy projekt się buduje i działa: tak.** `dotnet build`: 0 ostrzeżeń, 0 błędów. `npm run build` przechodzi
z jednym ostrzeżeniem o przekroczonym budżecie paczki. Aplikację uruchomiono lokalnie na czystej bazie
(własny kontener, migracje i seedy z repozytorium). Przejście wszystkich funkcji z rozdz. 2 trzema rolami
nie dało żadnej odpowiedzi 5xx. Wszystkie cytowane w pracy komunikaty zgadzają się z działaniem kopii roboczej.
Zastrzeżenie: część komunikatów cytowanych w pracy istnieje tylko w **niezatwierdzonych zmianach roboczych**.
W HEAD (1bb6d56) i zapewne w wersji wdrożonej brzmią inaczej (D2).

Legenda wag: **K** krytyczne, **W** ważne, **D** drobne.

---

## 1. Tekst i źródła

### 1.1. Zgłoszenia ważne (potwierdzone samodzielnie)

| # | [Pn] | Cytat / opis | Problem | Dowód | Proponowana poprawka | Waga |
|---|---|---|---|---|---|---|
| T1 | [P236] | „W chwili pomiaru obie odpowiadały przez HTTPS.” | Zostało odwołanie do usuniętych pomiarów. | wyciąg, wiersz 246 | „W dniu obserwacji obie witryny odpowiadały przez HTTPS.” | W |
| T2 | [P247] | „Dostępność panelu i publicznego punktu API przez HTTPS potwierdzono w obserwacji…”; „…identyfikowały oprogramowanie serwera jako Microsoft-IIS/10.0.” | W podsumowaniu jako wynik pracy podano obserwację witryn. To ślad po usuniętej części z próbami, a nagłówek serwera nie jest wnioskiem. | wyciąg, wiersz 257 | Usunąć oba zdania albo zastąpić je zdaniem „Aplikację wdrożono pod dwiema domenami (p. 4.1).” | W |
| T3 | [P61], [P163], [P167], [P182] | „. S**tan magazynowy**”, „Z**amówienie zewnętrzne**”, „**zamówienia serwer spra**wdza”, „przy**dziela zamówienia**” | Pogrubienie zaczyna się w środku wyrazu. Będzie to widać na wydruku. | document.xml: runy `. S` bez `<w:b/>`, po nich `<w:b/>tan magazynowy`. Podobnie `zamówienia serwer spra` i `dziela zamówienia`. | W P61 i P163 pogrubić całe definiowane terminy. W P167 i P182 usunąć pogrubienie. | W |
| T4 | [P253]–[P292] | Bibliografia | W żadnej pozycji nie ma kursywy, a IEEE wymaga jej dla tytułów książek, czasopism i zbiorów. | Po nagłówku „Bibliografia” w document.xml jest 0 znaczników `<w:i/>`. | Dodać kursywę zgodnie z IEEE. | W |
| T5 | [P168], Rysunek 3 | „Zrzut pochodzi z wersji, w której przycisk nosił etykietę „Przyjmij do realizacji”.” | Rysunek jest nieaktualny. Ma też stary nagłówek „Zamówienia do przyjęcia” i stary opis puli. | media/fig_2-7-pakowanie.png; storefront-packing-page.component.html:9–12, 65 („Przejmij do realizacji”) | Wymienić zrzut (sekcja 4) i usunąć to zdanie. | W |
| T6 | pakiet .docx | `word/media/image2.png` (Gartner Magic Quadrant for WMS, „© Gartner”) | Grafika chroniona prawem autorskim leży w pliku i ma relację `rId9`, ale tekst jej nie osadza. Można ją wyciągnąć z pliku, a program antyplagiatowy może ją zobaczyć. | `_rels/document.xml.rels`: rId9 → media/image2.png; w document.xml 0 odwołań do rId9 | Usunąć obraz i relację z pakietu. | W |
| T7 | [P147] | „Gdy inny magazyn ma taką samą podstawę, generator dołącza cztery znaki z identyfikatora magazynu.” | Przyrostek dostają wszystkie magazyny o tej samej podstawie, także te istniejące wcześniej. Przedrostek liczy się przy każdym numerowaniu, więc po dodaniu duplikatu ten sam magazyn numerował najpierw `WARSZAWA/PW/2026/000001`, a potem `WARSZAWA-FC42/PW/2026/000002`. | DocumentNumberGenerator.cs:60, 65–71; scratchpad/H/api-numeracja-role.log | Dopisać, że przyrostek (myślnik i 4 znaki Id) dostają wszystkie magazyny o tej samej podstawie, więc dodanie lub przemianowanie magazynu zmienia przedrostek kolejnych dokumentów. | W |
| T8 | [P158] (Tab. 5), [P160], [P165] | Odbiór wysyłki i przyjęcie ZZ | Odbiór wymaga uprawnienia „Akceptacja wysyłek”, a przyjęcie ZZ uprawnienia „Akceptacja zamówień zewnętrznych”. Domyślny Pracownik nie widzi „Przyjmij wysyłkę” ani „Odbierz” i dostaje 403. Tekst wspomina o takim wymaganiu tylko przy sklepie. | ShipmentsController.cs:46–47, 157–158; PurchaseOrdersController.cs:68–69; scratchpad/H/api-wysylki.log (403) | W p. 2.5 i 2.6 dopisać, że odbiór i przyjęcie wymagają uprawnień akceptacji, więc domyślnie wykonuje je Kierownik lub Administrator. | W |
| T9 | [P171] | „Operacje pracownika zmieniające zamówienie wymagają uprawnienia shipments.approve…” | „Pracownika” czyta się jak rolę Pracownik, która tego uprawnienia nie ma. Tekst podaje też kod techniczny zamiast nazwy z panelu, choć [P115] i Tab. 3 używają nazw. Administrator ma wszystkie uprawnienia zawsze, a nie „domyślnie”. | RolePermissionConfiguration.cs:31–48; StorefrontController.cs:272, 303, 357, 399, 458 | „Operacje obsługi magazynu… wymagają uprawnienia „Akceptacja wysyłek” (shipments.approve), które domyślnie ma Kierownik; Administrator ma wszystkie uprawnienia.” | W |
| T10 | [P80] | „Wysyłka rezerwuje towar w magazynie źródłowym od chwili utworzenia.” | Prośba do huba może powstać przy niepełnym stanie: rezerwacja jest wtedy częściowa, a resztę dorezerwowuje się przy akceptacji. | CreateShipmentRequestCommandHandler.cs:97–102 (`allowPartial: sourceIsHub`) | Dopisać wyjątek dla prośby do huba (z odsyłaczem do p. 2.5). | W |
| T11 | [P71], [P74], podpis [P69] (Tab. 1) | „PZ – przyjęcie od dostawcy”; „PW, RW – przychód i rozchód wewnętrzny” | Tabela powołuje się na [5, s. 7 i 32], ale w [5] nie ma dowodu PW. PZ obejmuje według [5] każde zwiększenie stanu, także z wewnątrz jednostki. | [5, s. 32]: „Dowód PZ dotyczy zwiększeń stanu magazynowego, w tym również zwiększeń … z wewnątrz” | PZ opisać jako „zwiększenie stanu (m.in. przyjęcie od dostawcy)”. Zaznaczyć, że PW to oznaczenie własne aplikacji, spoza JPK_MAG. | W |
| T12 | [P73] (Tab. 1) | „wysyłka międzymagazynowa (numeracja WZ)” | Prośba o wysyłkę to ta sama encja z tym samym obiegiem, ale ma numer `REQ`. | CreateShipmentRequestCommandHandler.cs:77 (`"REQ"`); CreateShipmentCommandHandler.cs:83 (`"WZ"`) | „(numeracja WZ, dla prośby REQ)” | W |
| T13 | [P52] | „…przekładają się bezpośrednio na koszty i utratę zaufania klientów.” | Teza motywacyjna bez źródła. | Akapit nie ma żadnego [n]. | Dodać przypis, np. [1, s. 155] lub [8, s. 147], albo osłabić do „mogą przekładać się na koszty…”. | W |
| T14 | [P247]–[P251] wobec [P55] | Podsumowanie | Brak zdania, że cel osiągnięto. Nie rozliczono dokumentów magazynowych (PW/RW/MM/KOR/INV, księga ruchów), choć cel je wymienia. | wyciąg, wiersze 55 i 257–261 | Dodać zdanie „Cel pracy został osiągnięty: …” z wyliczeniem elementów z [P55]. | W |
| T15 | [P251] | „Ograniczenia rozwiązania opisano w p. 3.8” | Pominięto ograniczenia z rozdz. 4: brak nagłówków bezpieczeństwa, brak procedury kopii zapasowych, migracje przy starcie i brak health checks. | [P241], [P244], [P245] | „…w p. 3.8 i 4.3” i jedno zdanie o ograniczeniach wdrożenia. | W |
| T16 | [P250] | „samo jego przyjęcie nie gwarantuje dostępności” | W pracy „przyjęcie” znaczy przyjęcie towaru, a tu chodzi o złożenie zamówienia. Łatwo też pomylić z „przejęciem”. | [P167]–[P168] | „samo jego złożenie nie gwarantuje dostępności” | W |
| T17 | [P236], [P245] | „obie odpowiadały przez HTTPS” | Panel odpowiada też przez zwykłe HTTP (200, bez przekierowania), a API przekierowuje kodem 307. Rozdz. 4 tego nie opisuje. | `curl http://magazyn.krdns.pl/` → 200, brak przekierowania; `http://magazynapi.krdns.pl/...` → 307 na https (8.12.2026); Program.cs:217–220 (UseHttpsRedirection) | W 4.3 dopisać, że panel nie przekierowuje HTTP na HTTPS (ograniczenie wdrożenia). | W |
| T18 | [P238], [P244] | „W tym samym procesie co API działają usługi w tle” | Pula aplikacji IIS domyślnie zatrzymuje się po 20 minutach bezczynności. Wtedy wygaszanie zamówień i przenoszenie historii stają, a rozdział o tym nie mówi. | Program.cs:74–75; dokumentacja IIS processModel (`idleTimeout` domyślnie 00:20:00) | Dodać zalecenie (AlwaysRunning, idleTimeout 0) albo opisać to jako ograniczenie. | W |
| T19 | [P85]–[P90] | nagłówek „1.4. Istniejące rozwiązania i luka” | Słowo „luka” nie pada w podrozdziale i luka nie jest nazwana wprost. | wyciąg, wiersze 87–92 | Dodać zdanie „Luką, na którą odpowiada projekt, jest…” albo zmienić tytuł na „Istniejące rozwiązania”. | W |
| T20 | [P17]–[P49] | Spis treści | To ręcznie wpisany tekst z polami PAGEREF, a nie pole TOC. Tytuły zgadzają się z nagłówkami, ale po usunięciu 4.4 numery stron mogą być nieaktualne. | document.xml: `PAGEREF MagAuditSection0…31`, brak `TOC \o` | Przed oddaniem w Wordzie Ctrl+A, F9. Najlepiej zastąpić spis automatycznym. | W |

### 1.2. Pytania do autora (strona tytułowa i metadane)

| # | [Pn] | Cytat | Pytanie | Waga |
|---|---|---|---|---|
| Q1 | [P9] | „Kierunek: Edukacja Techniczno-Informatyczna” | Podany kierunek to INT. Czy nazwa zgadza się z USOS i dyplomem? | W |
| Q2 | [P10] | „specjalność: Informatyka Stosowana ” | Czy taka specjalność istnieje? Na końcu jest zbędna spacja, wielkie litery są niekonsekwentne („Kierunek:” wielką, „specjalność:” małą). | D |
| Q3 | [P12] | „Nr albumu: s168304” | Przedrostek „s” wygląda na login uczelniany. Zwykle wpisuje się sam numer. | D |
| Q4 | [P16] | „Kraków 2027” | Daty obserwacji i dostępu są z grudnia 2026. Czy praca będzie złożona w 2027 r.? | D |
| Q5 | docProps/core.xml | `<dc:creator>Kamila</dc:creator>` | We właściwościach pliku jako autorka figuruje inna osoba. Będzie to widać w PDF i w systemie antyplagiatowym. Zmienić na autora pracy. | D |

### 1.3. Zgłoszenia drobne: treść

| # | [Pn] | Problem | Dowód | Poprawka |
|---|---|---|---|---|
| T21 | [P66], [P72]–[P73] | Wysyłka ma prefiks WZ i ruch „Wydanie (WZ / sprzedaż)”, a Tab. 1 przypisuje jej odpowiednik MM. Brak wyjaśnienia. | stock-movements-page.component.ts:83; DispatchShipmentCommandHandler.cs:95 | Jedno zdanie, dlaczego prefiks WZ odpowiada funkcjonalnie MM. |
| T22 | [P76], [P80] | „uzgodnienie stanu: INV i KOR” pomija ręczną korektę stanu (ruch „Korekta ręczna”), opisaną w [P137]. | InventoryController.cs:43–49 | Dopisać „oraz korekta ręczna stanu”. |
| T23 | [P86] | „a za poprawność danych odpowiada użytkownik” to wniosek własny dopisany do zdania z przypisem [3, s. 116]. | [3, s. 116–117] | Oznaczyć jako wniosek własny albo usunąć. |
| T24 | [P87] | [9, s. 111] w źródle dotyczy sytuacji, gdy funkcje WMS realizuje ERP lub MMS. W pracy sens skrócono. | [9, s. 111] | „Gdy główne funkcje WMS realizuje ERP, oddzielny WMS nie jest wymagany [9, s. 111].” |
| T25 | [P88] | „W opisanym studium przypadku” odnosi się do studium, którego praca wcześniej nie opisała. | [11, s. 84] | „W studium przypadku opisanym w [11]…” |
| T26 | [P93] | [12, s. 7] występuje dwa razy w jednym zdaniu. | wynik skryptu E | Zostawić jeden przypis. |
| T27 | [P61] | Definicje z [1, s. 156] i [3, s. 93] pochodzą od tego samego autora (Fertsch, 2006), cytowanego z drugiej ręki. | [1, s. 156] „(Fertsch, 2006)” | Opcjonalnie „za: Fertsch, cyt. w [1]” albo jedna definicja. |
| T28 | [P115] | „spełnia wszystkie wymagania dotyczące kodów uprawnień” jest niejasne. 17 to liczba z konfiguracji początkowej, a kod `roles.manage` jest tylko w kodzie. | RolePermissionRepository.cs:65–72; PermissionCodes.cs:5 | „Administrator przechodzi każde sprawdzenie uprawnień…” |
| T29 | [P130] | „jednostek dopuszczających ułamki”: decyduje stała lista symboli (kg, g, t, m, mb, cm, mm, l, ml, m2, m3), a nie cecha jednostki. | QuantityRules.cs:8–16 | Dopisać „(decyduje symbol jednostki, np. kg, m, l)”. |
| T30 | [P148] | Brzmi jak opis usuniętego rysunku lub obserwacji („Przykładowe wpisy…”). | brak rysunku księgi ruchów | Ujęcie ogólne: „Ruchy „Rezerwacja”… mają w kolumnie „Zmiana” 0, ponieważ…”. |
| T31 | [P150], [P155] | Braki są dorezerwowywane także przy nadaniu. Akceptacja jest możliwa dopiero wtedy, gdy hub ma całą brakującą ilość. | ShipmentReservationService.cs:85; DispatchShipmentCommandHandler.cs:46; H/api-prosby.log | „…przy akceptacji, możliwej dopiero gdy hub ma całą brakującą ilość”. |
| T32 | [P160] | Pominięto pole „Błędy lub skargi dotyczące zawartości”, którego treść trafia do historii wysyłki. Wyszukanie wysyłki wymaga przycisku „Skanuj”, bo Enter nie działa. | shipment-receive-modal.component.html:19–27, 72–78 | Wspomnieć o polu uwag i o przycisku „Skanuj”. |
| T33 | [P165] | Przy statusie „Zaakceptowane” przycisk „Dokument” widzi tylko użytkownik z uprawnieniem akceptacji. | purchase-orders-page.component.html:65–71 | Doprecyzować. |
| T34 | [P172] | Obsługa magazynu nie może anulować nowego zamówienia z puli (nie ma ono jeszcze magazynu). | StorefrontController.cs:459–466, 504–505 | „…zamówienie przejęte przez swój magazyn, przed spakowaniem”. |
| T35 | [P174] | Pominięto kafelki „Aktywne rezerwacje” i „W drodze”. Statystyki przepływu widzi tylko użytkownik z „Akceptacją wysyłek”. | warehouse-dashboard-page.component.html:16–40; WarehouseDashboardController.cs:20–30 | Dopisać oba kafelki i to, kto widzi statystyki. |
| T36 | [P181] | Dziennik wymaga `roles.manage`, którego nie da się przypisać innej roli. „W konfiguracji domyślnej” sugeruje, że da się. | AuditLogsController.cs:14; SavePermissionCommandHandler.cs:17 | „…wyłącznie dla Administratora”. |
| T37 | [P183] | Szablon wydruku sprawdza tylko obecność operatora, nie czasu. | print-document.ts:161–163 | „Gdy znany jest operator, szablon drukuje…”. |
| T38 | [P139] | Widok „Dokumenty magazynowe” otwiera się z kafla „Dokumenty PW/RW/MM”. | management-container.component.ts:61 | Podać nazwę kafla. |
| T39 | [P189], [P228] | „NgRx Signals… stanu logowania”: store trzyma tylko stan formularza (ładowanie, błąd), a sesję trzyma AccountService. | auth.store.ts:6–14; account.service.ts:47–54 | „…stanu formularza logowania”. |
| T40 | [P227] | „po wyborze kontekstu oddziału”: oddział ustawia się automatycznie, żaden guard nie wymaga wyboru. | account.service.ts:63, 84–85 | „…w kontekście aktywnego oddziału, ustawianego automatycznie”. |
| T41 | [P195]–[P196] | Zapowiedziano pięć projektów, ale opisano zależności czterech (brak MagazineAPIEvent). | MagazineAPIApplication.csproj:16–17; MagazineAPIEvent.csproj:13–14 | Zdanie o MagazineAPIEvent. |
| T42 | [P205], Rys. 6 | Rysunek pokazuje tylko rezerwacje wysyłek, bez StorefrontOrderAllocations. | StorefrontOrderAllocationConfiguration.cs:36–60 | Doprecyzować podpis albo użyć pełniejszego `fig_3-4-erd.png` (jest już w pakiecie, nieużywany). |
| T43 | Rys. 5, [P217] | „co 2 s” / „co 15 s” to przerwy po przebiegu, a nie okresy. [P217] wyjaśnia to tylko dla Rys. 7. | HistoryOutboxProcessor.cs:14–20; StorefrontReservationExpiryWorker.cs:13–19 | Na rysunku: „przerwa 2 s / 15 s po przebiegu”. |
| T44 | Rys. 5 | Rysunek nie pokazuje obejścia mediatora przez StorefrontController, które [P192] nazywa największym odstępstwem. | StorefrontController.cs:31–32 | Przerywana strzałka StorefrontController → EF Core. |
| T45 | [P237], [P238], [P245] | „nie zweryfikowano”, „nie weryfikowano”, „w sprawdzonych odpowiedziach” to słownictwo weryfikacji, które odsyła do usuniętych prób. | wyciąg, wiersze 247, 248, 255 | „Repozytorium nie zawiera tej reguły.”; „W odpowiedziach obu witryn nie było…”. |
| T46 | [P236] | Domena panelu nie występuje w repozytorium. | grep w repozytorium: brak „magazyn.krdns.pl” | Zaznaczyć, że adres pochodzi z wdrożenia. |
| T47 | [P238] | „Rejestruje on moduł AspNetCoreModuleV2”: web.config dodaje handler korzystający z modułu. Pominięto wymóg runtime ASP.NET Core 10 na serwerze. | web.config:10, 12 | Poprawić sformułowanie. |
| T48 | [P240] | „wykluczony… z kompilacji”: plik jest wykluczony tylko z kopiowania do katalogu wyjściowego. Pominięto walidację konfiguracji przy starcie. | MagazineAPI.csproj:26; ConfigurationValidator.cs:11–18 | „nie jest kopiowany do katalogu wyjściowego ani paczki publikacji”, plus zdanie o walidacji. |
| T49 | [P241], [P244] | Brak informacji, że po scaleniu migracji baza utworzona starszymi migracjami nie uruchomi API (README to opisuje). | README.md:307–308 | Jedno zdanie. |
| T50 | [P244] | Nie podano, gdzie trafiają logi pod IIS przy wyłączonym stdout. | Program.cs:196–198; appsettings.json:6 | Dopisać miejsce zapisu. |
| T51 | [P245] | Brak powiązania z kodem: Program.cs nie wywołuje UseHsts. | Program.cs:211–224 | Dopisać. |
| T52 | [P249] | „nagłówek wybiera” nie mówi, który nagłówek. | [P223] | „nagłówek X-Warehouse-Id”. |
| T53 | [P250] | „skupiają obsługę transakcji i audytu komend” to teza za mocna: część handlerów zapisuje audyt sama. | [P202] | „…i większości audytu…”. |
| T54 | [P196] | „MagazineAPIInfrastructure”: tak nazywa się katalog, a projekt i przestrzeń nazw to `MagazineAPInfrastructure`. | MagazineAPI.slnx:13 | „w projekcie MagazineAPInfrastructure (katalog MagazineAPIInfrastructure)”. |
| T55 | Rys. 6 | Kolumna „SKU” w kodzie nazywa się `Sku`. | Product.cs:7; AppDbContextModelSnapshot.cs:456 | Poprawić etykietę na rysunku. |

### 1.4. Zgłoszenia drobne: bibliografia

| # | [Pn] | Problem | Dowód | Poprawka |
|---|---|---|---|---|
| B1 | [P267]–[P292] | Pozycje Microsoft Learn mają różną kolejność elementów. [17] używa „EF Core”, a [31] i [33] „Entity Framework Core”. | tekst bibliografii | Jeden wzorzec. |
| B2 | [P267]–[P285] | Rok niejednolity: [15]–[28] są bez roku, a [31] i [33] mają 2026, choć strony mają daty 2022 i 2016. | `ms.date` stron; wyniki/E_titles.log | Wszędzie rok aktualizacji strony albo wszędzie bez roku. |
| B3 | [P265], [P288] | OWASP raz z rokiem 2024, raz 2026, choć strony nie podają daty. | cheatsheetseries.owasp.org | Ujednolicić. |
| B4 | [P272] | Tytuł zbioru różni się od strony („Tworzenie architektury nowoczesnych aplikacji internetowych przy użyciu platformy ASP.NET Core i platformy Azure”). | learn.microsoft.com/pl-pl/dotnet/architecture/modern-web-apps-azure/ | Wpisać tytuł ze strony. |
| B5 | [P275]–[P277] | Tytuł zbioru: na stronie „Mikrousługi .NET: architektura konteneryzowanych aplikacji .NET”. | …/dotnet/architecture/microservices/ | Wpisać tytuł ze strony. |
| B6 | [P267], [P278], [P287] | URL [15], [26], [35] przekierowują na nowe adresy. | wyniki/E_http.log | Podać adresy docelowe. |
| B7 | [P254], [P255] | DOI są podane niejednolicie: [2] (10.5604/01.3001.0011.7272) i [3] (10.34658/9788367934909) go nie mają. | strony repozytoriów | Dodać DOI. |
| B8 | [P292] | „Stosowanie migracji — EF Core” ma dopisek z tytułu karty przeglądarki. | nagłówek strony: „Stosowanie migracji” | Usunąć dopisek. |
| B9 | [P256] | Link api.sejm.gov.pl zwraca „Request Rejected” przy pobieraniu programowym (niepotwierdzone w zwykłej przeglądarce). Sam akt i przepisy są poprawne. | curl; eli.gov.pl …/D20260522Lj.pdf | Sprawdzić ręcznie; ewentualnie podać adres z eli.gov.pl jak w [14]. |

Niezweryfikowane z braku dostępu (to nie są błędy): [2] (s. 74–76, 70, 75), [7] (s. 41, 44), [9] s. 108 i 111 (A sprawdził sens [9, s. 111]).

### 1.5. Zgłoszenia drobne: język i forma

| # | [Pn] | Problem | Poprawka |
|---|---|---|---|
| J1 | podpisy [P69]…[P219] | Po numerze nie ma separatora. Źródło raz w nawiasie okrągłym, raz w kwadratowym, a kwadratowy myli się z przypisami. | „Tabela 1. … (opracowanie własne na podstawie [5, s. 7 i 32])”, „(opracowanie własne)”. |
| J2 | [P137], [P150], [P163], [P165]×2, [P167], [P221] | Podwójna kropka: „…dla MM.”.” | Jedna kropka po cudzysłowie. |
| J3 | [P53], [P87], [P88] | ERP bez kursywy, WMS z kursywą; skróty rozwinięto ponownie w 1.4. | Kursywa dla obu; w 1.4 same skróty. |
| J4 | [P95], [P178] / [P150], [P167], [P233] | „huba” obok „hubu”. | Wszędzie „hubu”. |
| J5 | [P92], [P249] / [P56], [P188] | „panel pracownika” obok „panel pracowników”. | Wszędzie „panel pracowników”. |
| J6 | [P198] / [P199]–[P213] | „polecenia” obok „komendy”. | „polecenia (komendy)”, dalej „komendy”. |
| J7 | [P131], [P216], [P233] / [P209] | „unikalny” obok „unikatowy”. | Wszędzie „unikatowy”. |
| J8 | [P174], [P176] | „kafelki” obok „kafle”. | „kafelki”. |
| J9 | [P233], [P228] | „moduł dashboard”, „serwis” obok „usługa”. | „moduł pulpitu (katalog dashboard)”, „usługi”. |
| J10 | [P67] / [P171] | „przewoźnik” obok „kurier”. | „przewoźnik”. |
| J11 | [P66] | „stanem „W drodze”” myli się ze stanem magazynowym. | „statusem „W drodze””. |
| J12 | [P136] | „Wysłanie wysyłki” to tautologia. | „Nadanie wysyłki”. |
| J13 | [P84], [P125], [P130] | W nazwach ról raz wielka, raz mała litera. | Role wielką literą, konsekwentnie. |
| J14 | [P52] i dalej | „oddział” i „magazyn” zamiennie, bez definicji. | W 1.1: „W pracy oddział oznacza pojedynczy magazyn sieci.” |
| J15 | [P187], [P228] | „magazyn” w znaczeniu technicznym (data store, store). | „Do przechowywania danych…”, „magazyn stanu (store)”. |
| J16 | [P53], [P80] | Kalka „wspierać”. | „obsługują”, „ułatwia”. |
| J17 | [P150], [P155] | „największą sumę” (logicznie wybiera się magazyn), „remis”, „dorezerwowywane”. | „magazyn o największej sumie…; przy równych sumach…”. |
| J18 | [P115], [P188], [P221], [P223], [P225] | Sformułowania potoczne („ani jednej klasy”, „Administrator przechodzi zawsze.”, „Naruszenie daje odpowiedź 400.”). | „nie ma klas NgModule”, „…skutkuje odpowiedzią 400”. |
| J19 | [P186] | „platforma” trzy razy w zdaniu; „open source” bez kursywy. | Przeredagować. |
| J20 | [P90], [P127], [P188], [P189], [P207] | FIFO, SKU, framework, handler, ERD bez wyjaśnienia przy pierwszym użyciu. | Rozwinąć przy pierwszym użyciu. |
| J21 | [P196], [P237] | „740 linii”, „w pierwszej linii”. | „wierszy”, „w pierwszym wierszu”. |
| J22 | [P228], [P229] | Zdania zaczynają się od identyfikatora pisanego małą literą. | „Magazyn authStore…”, „Interceptor authInterceptor…”. |
| J23 | [P51]/[P78]; [P65]/[P139]; [P238]/[P241]/[P244]; CORS ×4 | Powtórzenia treści w różnych miejscach. | W 4.3 odesłać do 3.6 i 4.2. |
| J24 | [P212], [P213] | Brak nazwy podejścia optymistycznego; „Serializable” obok „SERIALIZABLE”. | „W podejściu optymistycznym EF Core…”; jeden zapis. |
| J25 | [P111] | Jedno zdanie z dziewięcioma średnikami. | Lista wypunktowana. |
| J26 | [P65], [P66] | „numer… prowadzony osobno”, „Kod odrzuca dokument”. | „numer z licznika prowadzonego osobno…”, „Serwer odrzuca…”. |
| J27 | [P174], [P180], [P67] | Brak „o tym”; powtórzenia („dokumentu… udokumentować dokumentem”). | „decyzję o tym, który…”; „zaewidencjonować dokumentem PW”. |
| J28 | [P236] | Dwa formaty daty w jednym akapicie („5 grudnia 2026 r.” i „26.02.2027”). | „26 lutego 2027 r.” |
| J29 | [P195] | Akapit z jednego zdania. | Połączyć z [P196]. |

---

## 2. Ścieżki

Sprawdzono 121 wierszy (nazwy plików, klas, metod, komponentów, tras, tabel, kolumn, ograniczeń, ustawień i uprawnień).
Pełna tabela „nazwa w pracy | znaleziona ścieżka:linia albo BRAK” jest w
`/private/tmp/claude-501/s/525772725118/scratchpad/wyniki/G.md`. Nazw oznaczonych jako BRAK nie ma. Różnice są dwie:

| # | [Pn] | Nazwa w pracy | Znaleziono | Uwaga | Waga |
|---|---|---|---|---|---|
| S1 | [P196] | MagazineAPIInfrastructure (jako projekt) | MagazineAPI/MagazineAPI.slnx:13 → `MagazineAPInfrastructure.csproj` | Katalog ma „API”, a projekt i przestrzeń nazw „AP” (= T54). | D |
| S2 | Rys. 6 | Products.SKU | MagazineAPIDomain/Entities/Product.cs:7 (`Sku`) | Inna wielkość liter (= T55). | D |

Zgadzają się m.in.: 25 DbSet i 2 tabele historii, 18 kontrolerów („pozostałe 17” poza StorefrontController),
StorefrontController ma 740 linii, 14 z 207 plików importuje EF Core, 9 klas EventListeners, 17 uprawnień w bazie,
limity 10/20/120 na minutę, interwały 2 s i 15 s, ograniczenia CK_*, kolumny RowVersion i AvailableQuantity,
trasa /api/Storefront, web.config.

---

## 3. Działanie

### 3.1. Build

| Krok | Wynik |
|---|---|
| `dotnet build` (SDK 11.0.100, net10.0) | 0 ostrzeżeń, 0 błędów |
| uruchomienie API | Wymaga `DOTNET_ROLL_FORWARD=Major`, bo na komputerze jest tylko runtime 11. README:26 podaje SDK 10, a obejście opisuje dopiero README:296. |
| `npm ci` | „49 vulnerabilities (27 moderate, 18 high, 4 critical)” oraz ostrzeżenie install-scripts dla 5 pakietów |
| `npm run build` | „bundle initial exceeded maximum budget”: 703,21 kB przy budżecie 500 kB (angular.json:48) |
| log API | 5× EF Core MultipleCollectionIncludeWarning [20504] |
| przeglądarka | Tylko celowo wywołane 401/400/403/409, żadnych 5xx. CORS nie blokuje (`*`). |

Logi: `/private/tmp/claude-501/s/525772725118/scratchpad/H/build-api.log`, `build-spa.log`, `npm-ci.log`, `api.log`.

### 3.2. Zgłoszenia (kod, konfiguracja, wdrożenie). Do wprowadzenia przez autora

| # | Funkcja / ekran | Problem | Dowód | Proponowana poprawka | Waga |
|---|---|---|---|---|---|
| D1 | Numeracja dokumentów | Przedrostek magazynu liczy się przy każdym numerowaniu. Dodanie magazynu o tej samej podstawie zmienia przedrostek istniejącego, więc jeden magazyn ma dwa przedrostki w tym samym roku i liczniku. | DocumentNumberGenerator.cs:60, 65–71; H/api-numeracja-role.log | Zapamiętywać przedrostek w magazynie przy jego utworzeniu (tekst: T7). | W |
| D2 | Komunikaty z rozdz. 2 | „…z listy kontrolnej…” (×2) i „Nie znaleziono magazynu, który pokrywa całe zapotrzebowanie…” są tylko w niezatwierdzonych zmianach. HEAD ma „z checklisty” i „z pełnym zapotrzebowaniem”. HEAD usuwa też pozycje z ilością 0 w formularzu zamówienia uzupełniającego. | `git diff` ReceivePurchaseOrderCommandHandler.cs:45, ReceiveShipmentCommandHandler.cs:47, CreateShipmentRequestCommandHandler.cs:183, replenishment-order-modal.component.ts:141 | Zatwierdzić i wdrożyć zmiany robocze przed oddaniem, tak żeby wdrożona wersja zgadzała się z tekstem. | W |
| D3 | Panel na produkcji | http://magazyn.krdns.pl/ odpowiada 200 bez przekierowania na HTTPS. Brak HSTS, CSP i X-Content-Type-Options. | curl 8.12.2026; scratchpad/D/naglowki.txt | Reguła przekierowania w IIS i nagłówki bezpieczeństwa. | W |
| D4 | Usługi w tle pod IIS | Domyślny idleTimeout puli (20 min) zatrzymuje wygaszanie zamówień i outbox. | Program.cs:74–75 | Pula AlwaysRunning, idleTimeout 0, preload. | W |
| D5 | Przyjęcie wysyłki | Enter w polu skanowania nie wyszukuje wysyłki. Działa tylko przycisk „Skanuj”, a czytnik kończy kod Enterem. | shipment-receive-modal.component.html:3, 19–27, 45; zrzuty/H-przyjecie-enter.jpg | Enter → findShipment(). | D |
| D6 | Produkty, edycja | Pole „Kategoria” nie jest oznaczone jako wymagane. Zapis bez niej daje 400 i ogólny komunikat „Nie udało się zapisać danych.”. | product-modal.component.html:54–59; H/api-katalog.log | Oznaczyć pole jako wymagane. | D |
| D7 | Lokalizacje | Duplikat kodu daje ogólny komunikat „Dane są powiązane…” i wyjątek DbUpdateException w logu. | Program.cs:205; H/api-lokalizacje.log | Sprawdzać duplikat w handlerze. | D |
| D8 | Wygaszanie SW | Nieprzejęte zamówienie wygasa z wpisem „Upłynął termin rezerwacji zamówienia.”, choć nie ma rezerwacji. | StorefrontReservationExpiryWorker.cs:41 | Rozróżnić termin przejęcia i termin kompletacji. | D |
| D9 | Uprawnienie `roles.manage` | Jest poza 17 uprawnieniami w bazie i nie da się go utworzyć, więc dziennika nie można udostępnić innej roli. | PermissionCodes.cs:5; SavePermissionCommandHandler.cs:17 | Świadoma decyzja albo seed uprawnienia. | D |
| D10 | Paczka panelu | Initial bundle ma 703 kB przy budżecie 500 kB. | build-spa.log; angular.json:48 | Lazy loading ApexCharts albo podniesienie budżetu. | D |
| D11 | Zależności npm | 49 podatności, w tym 4 krytyczne. | npm-ci.log | `npm audit`, aktualizacja. | D |
| D12 | README | Wymaga SDK 10, a obejście DOTNET_ROLL_FORWARD jest dopiero w README:296. | README.md:26, 296 | Przenieść uwagę do sekcji „Wymagania”. | D |

Czego nie sprawdzono: fizycznego wydruku (sprawdzono przechwycony HTML), odczytu kodów QR i Code 128 czytnikiem,
równoległego przejęcia tego samego zamówienia (sprawdzono tylko kolejno), wygaśnięcia po rzeczywistych 24 h
(termin ustawiono w bazie), wersji wdrożonej poza oglądaniem stron.

---

## 4. Design

### 4.1. Rysunki do wymiany

| Rysunek | Stan | Nowy zrzut | Uwagi |
|---|---|---|---|
| Rys. 1 „Lista produktów w katalogu” | aktualny: układ, kolumny i przyciski zgadzają się z panelem | – | – |
| Rys. 2 „Stany magazynowe” | aktualny: kolumny „Ilość / Rezerwacja / Dostępne” | – | Dane spójne z Rys. 4 (864 / 42 / 8). |
| **Rys. 3 „Zakupy do spakowania”** | **nieaktualny**: przycisk „Przyjmij do realizacji”, nagłówek „Zamówienia do przyjęcia”, stary opis puli | `/private/tmp/claude-501/s/525772725118/scratchpad/zrzuty/H-rys3.png` (aktualny układ) | Zrzut H zawiera dane testowe recenzji (klient „X”, „Recenzja kabel UTP”). Do pracy zrobić nowy zrzut na czystych danych z seedów i obciąć menu boczne z logo „Magazine”. |
| Rys. 4 „Pulpit” | aktualny: kafelki, przełącznik 7/30/90 dni, wykres | – | – |
| Rys. 5 (architektura) | do poprawki etykiet | – | T43 (przerwy 2 s/15 s), T44 (StorefrontController). |
| Rys. 6 (ERD) | do poprawki | – | T55 (`Sku`), T42 (brak alokacji sklepu). Pełniejszy `fig_3-4-erd.png` jest już w pakiecie. |
| Rys. 7 (outbox) | aktualny | – | – |

Pozostałe zrzuty porównawcze: `zrzuty/H-rys1.png`, `H-rys2.png`, `H-rys4.png`. Pomniejszone kopie obok rysunków
z pracy są w `/private/tmp/claude-501/s/525772725118/scratchpad/I/`.

### 4.2. Spójność wizualna i teksty interfejsu. Do wprowadzenia przez autora

| # | Ekran | Problem | Dowód | Proponowana poprawka | Waga |
|---|---|---|---|---|---|
| G1 | Panel, menu boczne; wydruki; sklep | Angielska nazwa „Magazine” w polskim interfejsie, a tytuł karty to „Magazyn – system magazynowy”. Sklep nazywa się „Magazine Store”. Nazwa widoczna na zrzutach może prowokować pytania o nazwę aplikacji. | navigation-bar.component.html:6; print-document.ts:175; StorefrontDemo/index.html:6 | Jedna polska nazwa (np. „Magazyn”, „Sklep – części komputerowe”). | W |
| G2 | Pakowanie, zamówienia sklepu | Status „Przyjęte do realizacji” obok przycisku „Przejmij do realizacji” i sekcji „Zamówienia do przejęcia”. Praca używa słowa „przejęcie”. | storefront-orders-page.component.ts:56; storefront-packing-page.component.html:160, 170 | Status „Przejęte do realizacji”. | D |
| G3 | Przyjęcie wysyłki | Nagłówek „Checklist odbioru” po angielsku. Praca mówi „lista kontrolna”. | shipment-receive-modal.component.html:52–54 | „Lista kontrolna odbioru”. | D |
| G4 | Ruchy magazynowe | Kolumna „Dokument” przy korekcie ręcznej pokazuje angielskie „Inventory”. | stock-movements-page.component.html:43 | „—” albo „Korekta ręczna”. | D |
| G5 | Pakowanie, 1440 px | Tabela „Moje zamówienia do spakowania” nie mieści się: status ucięty („Przyjęte do realiza…”), pojawia się poziomy pasek przewijania. Ten sam problem widać na Rys. 3 w pracy („Prz…”). | zrzuty/H-rys3.png | Zawijanie statusu albo węższe kolumny. | D |
| G6 | 768 px (Wysyłki, Stany, Produkty) | Menu przechodzi na górę i działa poprawnie, strona nie ma poziomego przewijania. Tabele przewijają się jednak poziomo wewnątrz kontenera: przy 768 px widać tylko „Numer”, „Trasa” i akcje, a status jest ukryty. | zrzuty/I-768-wysylki.jpg; pomiar DOM: prawa krawędź tabeli wysyłek 1400 px przy szerokości 768 px | Ukryć mniej ważne kolumny albo pokazać status pod numerem. | D |
| G7 | Pulpit, wykres | `curve: 'smooth'` na danych dziennych rysuje wartości pośrednie i przestrzały poniżej zera, których nie ma w danych (widać na Rys. 4). „szt.” sumuje różne jednostki. | warehouse-flow-stats.component.ts:85 | `curve: 'straight'` albo wykres słupkowy. | D |
| G8 | Sklep | Brak favicony (`href="data:,"`). | StorefrontDemo/index.html:7 | Dodać ikonę. | D |
| G9 | Panel, tytuły kart | Wszystkie trasy mają ten sam tytuł „Magazyn – system magazynowy”. | index.html:5; pomiar `document.title` na 7 trasach | `title` w trasach (TitleStrategy). | D |

Bez zastrzeżeń: favicona panelu (favicon.ico 200, image/x-icon, plus PNG 192 px), `lang="pl"`, format kwot
(„1 149,00 zł”) i dat („05.12.2026 18:47”) jednolity, kolory i typografia spójne między widokami.
Nie sprawdzono sklepu przy 768 px ani stanów pustych i ładowania na wszystkich ekranach. Ten krok wykonano
skrótowo, bez osobnego agenta I, żeby ograniczyć koszt.

---

## 5. Odrzucone i połączone zgłoszenia

| Zgłoszenie | Źródło | Decyzja |
|---|---|---|
| „17 kontrolerów” w pracy a 18 w kodzie | C/G | Odrzucone: praca pisze „pozostałe 17” obok StorefrontController; razem 18 (Controllers/*.cs). |
| „Przypisanie nazwy magazynu na dole menu – do sprawdzenia” | B | Odrzucone: zrzuty H pokazują wybór magazynu w lewym dolnym rogu, zgodnie z tekstem. |
| `HistoryRepository<T>` a `HistoryRepository<TEntity>` | G | Odrzucone: to tylko inna nazwa parametru generycznego. |
| Tytuł widoku „Dokumenty magazynowe” a kafel „Dokumenty PW/RW/MM” | G | Nie jest błędem, bo tytuł widoku jest poprawny. Zostawione jako drobna sugestia T38. |
| Publiczny `sw.js` serwowany przez API | D | Odrzucone jako zgłoszenie do tekstu: nie dotyczy treści pracy. |
| [P237] „reguła działa na serwerze” | D | Połączone z T45: chodzi o sformułowanie, a nie o fakt. |
| Pozycje o „pomiarze”, „potwierdzonej” dostępności, „przyjęciu” zamówienia, pogrubieniach, Rys. 3, [12] ×2, roku w bibliografii | A, B, D, E, F, H | Duplikaty scalone w T1–T5, T16, T26, B2. |
| Kropki w podpisach, „Przesunięcie — wydanie” z pauzą | F | Pauza zgodna z kodem (stock-movements-page.component.ts:91), więc nie zgłaszam. |
| Pytania o kierunek, specjalność, numer albumu, rok | F | Przeniesione do pytań do autora (Q1–Q4), bo nie da się ich rozstrzygnąć z repozytorium. |

---

## 6. Po zatwierdzeniu

Poprawki tekstu (sekcja 1, rysunki z sekcji 4.1 tylko po dostarczeniu nowych zrzutów, T6 i Q5) wprowadzę
bezpośrednio w `Praca inżynierska.docx`. Kopię oryginału już zrobiłem:
`/private/tmp/claude-501/s/525772725118/scratchpad/docx/oryginal-kopia.docx`.
Edycja OOXML w miejscu z zachowaniem kursywy i pogrubień, potem sprawdzenie XML, kolejności cytowań 1..n i braku „Magazine v2”.
Poprawki kodu i designu (sekcje 3.2 i 4.2) są tylko opisane.

---

## 7. Wprowadzone po zatwierdzeniu (8.12.2026)

W `Praca inżynierska.docx` (kopia sprzed zmian: `/private/tmp/claude-501/s/525772725118/scratchpad/docx/oryginal-kopia.docx`):
- T1, T2: usunięte zdanie o „pomiarze” w [P236] i dwa zdania o obserwacji witryn w [P247];
- T3: usunięte pogrubienia w środku wyrazów w [P61], [P163], [P167], [P182];
- T4: kursywa tytułów książek, czasopism i zbiorów w bibliografii; akty prawne [4] i [14] oraz nazwy serwisów WWW bez kursywy;
- T5: Rysunek 3 wymieniony na zrzut aktualnego panelu na czystych danych z seedów (`zrzuty/rys3-nowy.png`), zdanie o starej etykiecie usunięte;
- T6: usunięta grafika `image2.png` i relacja `rId9`;
- T7: [P147] opisuje przyrostek dla wszystkich magazynów o tej samej podstawie i skutek przemianowania;
- T8: [P160] i [P165] podają uprawnienia „Akceptacja wysyłek” i „Akceptacja zamówień zewnętrznych”;
- T14: [P247] stwierdza osiągnięcie celu z wyliczeniem elementów z [P55];
- Q5: autor we właściwościach pliku: Szczepan Abramczyk.
Sprawdzono: poprawny XML wszystkich części, cytowania rosną 1..40, brak „Magazine v2” i „pomiar”.

W kodzie panelu (niezatwierdzone): media queries w `main-layout.component.scss` (brak pustego pasa przy jednej kolumnie),
`shipments-page.component.scss` i `storefront-packing-page.component.scss` (status widoczny przy 1440 i 768 px, bez przewijania w bok).
`npm run build` przechodzi; jedyne ostrzeżenie to istniejący wcześniej budżet paczki.

### 7.1. Druga runda (8.12.2026)

Kopia pliku sprzed drugiej rundy: `/private/tmp/claude-501/s/525772725118/scratchpad/docx/runda1-kopia.docx`.
Skrypt zmian: `/private/tmp/claude-501/s/525772725118/scratchpad/tools/edit_docx2.py`, zmienione akapity po poprawkach:
`/private/tmp/claude-501/s/525772725118/scratchpad/zmiany-runda2.txt`.

Wprowadzone w `Praca inżynierska.docx`:
- treść: T9–T13, T15–T19, T21–T41, T45–T54;
- T42: zamiast wymiany rysunku [P205] dopowiada, że rezerwacje zamówień ze sklepu (StorefrontOrderAllocations) pominięto na Rys. 6;
- T43, T44: [P192] wyjaśnia, że 2 s i 15 s to przerwy po przebiegu i że schemat nie pokazuje bezpośredniego dostępu StorefrontController do bazy;
- język: J1–J29 (podpisy „Tabela 1. … (opracowanie własne)”, jedna kropka po cytowanym komunikacie, „hubu”, „panel pracowników”, „unikatowy”, „kafelki”, role wielką literą, [P111] rozbity na zdania, [P195] rozbudowany zamiast łączenia z [P196]);
- Q2: „Specjalność: Informatyka Stosowana” bez końcowej spacji;
- bibliografia B1–B9: jeden wzorzec dla Microsoft Learn, rok z `ms.date`, OWASP, NgRx i Angular bez roku, tytuły zbiorów [20] i [23]–[25] ze stron, nowe adresy [4], [15], [26], [35] (z datą dostępu 08.12.2026), DOI w [2] i [3], tytuł [40];
- naprawiona kolejność `<w:i/>` w 19 runach kursywy z pierwszej rundy (zgodnie ze schematem OOXML).

Nie dało się poprawić tekstem: T55 (etykieta „SKU” na Rys. 6, kolumna w kodzie to `Sku`) wymaga edycji obrazu.
T20: numery stron w spisie treści odświeżone w pliku według paginacji Worda (44 strony; od p. 1.4 przesunięcie o +1, Bibliografia na s. 41).
Kopia sprzed odświeżenia: `/private/tmp/claude-501/s/525772725118/scratchpad/docx/runda2-kopia.docx`.
Sprawdzono: poprawny XML, test archiwum, cytowania rosną 1..40, brak „Magazine v2”, „pomiar” i podwójnych kropek, plik otwiera się w textutil.

W kodzie panelu (niezatwierdzone): „Checklist odbioru” i „Checklist przyjęcia” zmienione na „Lista kontrolna odbioru”
i „Lista kontrolna przyjęcia” (G3); nazwy klas i zmiennych zostały angielskie.
