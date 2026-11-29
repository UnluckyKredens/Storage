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
