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
