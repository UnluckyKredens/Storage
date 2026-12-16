# Pytania do obrony

Materiał dotyczy aplikacji do zarządzania siecią magazynów. Wyniki liczbowe pochodzą z udokumentowanych prób lokalnych z 5 grudnia 2026 r. [Opis pomiarów](fable/kontekst/05-pomiary.md), [wyniki surowe](fable/kontekst/wyniki-testow.json).

1. **Dwa różne zamówienia sklepu dotyczą ostatniej dostępnej sztuki. W którym momencie system przydziela towar konkretnemu klientowi?**

   Przy składaniu zamówienia sklep sprawdza, czy jeden magazyn może pokryć wszystkie pozycje, po czym zapisuje zamówienie w puli. Kilka zamówień może przejść sprawdzenie na podstawie tego samego zapasu. Rezerwacja powstaje przy przejęciu zamówienia przez magazyn, po ponownym sprawdzeniu dostępnej ilości. Klucz idempotencji chroni przed powieleniem tego samego żądania, a klient może wysłać dwa odrębne zamówienia z różnymi kluczami lub bez kluczy. [Kontroler sklepu](../MagazineAPI/MagazineAPI/Controllers/StorefrontController.cs).

2. **Co dokładnie wykazała próba 40 równoległych wysyłek i jak sprawdzić konflikt wysyłki z zamówieniem ze sklepu?**

   W próbie lokalnej 40 żądań utworzenia wysyłki żądało po 10 sztuk przy stanie 160 i braku wcześniejszych rezerwacji. Przyjęto 16 żądań, a 24 zwróciły HTTP 400. Stan całkowity pozostał równy 160, rezerwacja wzrosła do 160, a ilość dostępna spadła do zera. W udokumentowanym pomiarze nie wykonano próby mieszanej. W takiej próbie należy zsynchronizować utworzenie wysyłki i przejęcie wcześniej złożonego zamówienia, gdy oba żądania potrzebują ostatniej sztuki z tego samego magazynu. Należy porównać odpowiedzi, sumę aktywnych rezerwacji i ruchy obu operacji ze stanem końcowym. [Pomiar P2](fable/kontekst/05-pomiary.md), [ograniczenie ilości w bazie](../MagazineAPI/MagazineAPIInfrastructure/Persistence/Configurations/InventoryConfiguration.cs).

3. **Dlaczego jedna blokada obejmuje wszystkie magazyny i jakie dane uzasadniłyby jej zawężenie?**

   Wspólny zasób blokady upraszcza koordynację ścieżek, które modyfikują stany lub zależą od odczytów z kilku oddziałów. Ceną jest oczekiwanie także wtedy, gdy żądania dotyczą różnych magazynów. W próbie 40 wysyłek mediana czasu odpowiedzi wyniosła 572 ms przy zakresie od 295 do 730 ms. To czasy całych żądań w środowisku testowym. Żeby ocenić zawężenie blokady, trzeba porównać przepustowość, 95. percentyl opóźnienia i częstość konfliktów dla operacji na wspólnych oraz rozłącznych zapasach, a także ustalić kolejność blokad dla operacji wielomagazynowych. [Jednostka pracy i blokada](../MagazineAPI/MagazineAPIInfrastructure/Configuration/UnitOfWork.cs), [pomiar P2](fable/kontekst/05-pomiary.md).

4. **Jak rozliczysz wysyłkę, gdy magazyn docelowy dostanie mniej sztuk, niż figuruje w dokumencie?**

   Wersja projektu opisana w pracy wymaga potwierdzenia wszystkich pozycji listy kontrolnej i przy odbiorze księguje ilości z dokumentu. Odbioru częściowego nie opisano jako dostępnej funkcji. W odpowiedzi rozróżnij ilość wysłaną, fizycznie odebraną i pozostającą do wyjaśnienia. Jeżeli funkcja zostałaby dodana, każdą różnicę należałoby powiązać z pozycją dokumentu, a korektę lub reklamację odnotować bez zmiany pierwotnego wydania. Próby ujemne obejmowały próbę odbioru przed wysłaniem, z HTTP 400. To inny przypadek niż fizyczny niedobór w dostawie. [Wyniki prób P4](fable/kontekst/05-pomiary.md).

5. **Co stanie się po przerwaniu procesu między zapisem w bazie historii a oznaczeniem wiadomości skrzynki nadawczej jako przetworzonej?**

   Po ponowieniu procesor szuka wpisu historii o identyfikatorze wiadomości. Jeżeli wpis istnieje, pomija ponowny zapis i oznacza wiadomość jako przetworzoną. Przy niedostępności bazy historii wiadomość pozostaje do ponowienia. Błąd deserializacji lub obsługiwany trwały błąd danych jest logowany, a wiadomość może zostać oznaczona jako przetworzona mimo braku wpisu. W próbie P3 pojedynczy wpis akceptacji pojawił się po 1,11 s. Pomiar dotyczył opóźnienia przy działających bazach. Zachowanie po przerwaniu procesu wymaga osobnej próby sprawdzającej identyfikator wpisu i pola wiadomości w obu bazach. [Procesor skrzynki nadawczej](../MagazineAPI/MagazineAPI/Services/HistoryOutboxProcessor.cs), [pomiar P3](fable/kontekst/05-pomiary.md).
