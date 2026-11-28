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
