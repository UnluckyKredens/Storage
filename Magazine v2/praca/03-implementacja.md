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
