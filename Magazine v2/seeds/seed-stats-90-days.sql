/*
    Codzienny ruch z ostatnich 96 dni (pełne 90 dni statystyk z zapasem), tak jak w działającej sieci magazynów
    (sprzedaż sklepu, dostawy, wysyłki między magazynami, wydania wewnętrzne, anulowane zamówienia).

    Każdego dnia roboczego zaczyna się nowa fala towaru, a fale nakładają się na siebie:
      1. Rano magazyn przeładunkowy przyjmuje zamówienie zewnętrzne (ZZ).
      2. Tego samego dnia rozsyła towar wysyłkami (MM) do pozostałych magazynów, które odbierają go dzień później.
      3. Przez kolejne dni (także w weekendy) każdy magazyn sprzedaje towar zamówieniami sklepu (SW).
      4. Pojedyncze sztuki schodzą wydaniem wewnętrznym (RW), a część zamówień sklepu jest anulowana.

    W każdej fali przyjęcia równają się wydaniom, więc skrypt nie zmienia bieżących stanów (tabela Inventory).
    Produkt jest pomijany w fali, w której trakcie ma już jakikolwiek ruch w księdze, dzięki czemu istniejące
    dokumenty i salda pozostają spójne. Dobór produktów i ilości jest pseudolosowy, ale powtarzalny.

    Skrypt zapisuje: zamówienia ZZ, wysyłki MM, zamówienia sklepu SW, wydania RW, księgę ruchów, liczniki numeracji
    oraz zdarzenia historii w tabeli outbox. Uruchomione API przenosi je do bazy historii partiami
    po 100 wpisów, więc wykresy przepływu wypełniają się stopniowo: od kilkunastu do kilkudziesięciu minut,
    zależnie od szybkości serwera bazy. Sprzedaż sklepu i listy dokumentów są widoczne od razu.
    Autorami dokumentów są kierownicy i pracownicy magazynów, a gdy ich nie ma, administrator.

    Wymagania:
      - załadowany katalog (seeds/seed-computer-parts-items.sql),
      - magazyn przeładunkowy i co najmniej jeden zwykły magazyn, każdy z lokalizacją,
      - co najmniej jeden kontrahent i konto administratora.

    Idempotencja: zamówienie zewnętrzne z notatką STATS-90 oznacza, że dane już załadowano.

    Użycie (flaga -I jest wymagana):
      sqlcmd -C -I -f 65001 -S <serwer> -d <baza> -U <użytkownik> -P <hasło> -i seeds/seed-stats-90-days.sql
*/

SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;

IF EXISTS (SELECT 1 FROM dbo.PurchaseOrders WHERE Notes = N'STATS-90')
BEGIN
    PRINT N'Dane statystyczne są już załadowane - nic nie zrobiono.';
    RETURN;
END;

DECLARE @Admin uniqueidentifier =
(
    SELECT TOP (1) u.Id
    FROM dbo.Users u
    JOIN dbo.Roles r ON r.Id = u.RoleId
    WHERE r.Name = N'Administrator'
    ORDER BY CASE WHEN u.Login = N'admin' THEN 0 ELSE 1 END, u.Login
);

IF @Admin IS NULL
    THROW 50001, N'Brak konta administratora.', 1;

DECLARE @Hub uniqueidentifier = (SELECT TOP (1) Id FROM dbo.Warehouses WHERE IsHub = 1 ORDER BY Name);

IF @Hub IS NULL
    THROW 50002, N'Brak magazynu przeładunkowego.', 1;

IF NOT EXISTS (SELECT 1 FROM dbo.Contractors)
    THROW 50003, N'Brak kontrahenta, który mógłby być dostawcą.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @Now datetime2 = SYSUTCDATETIME();
    DECLARE @Today date = CAST(@Now AS date);

    ---------------------------------------------------------------------------
    -- Magazyny, lokalizacje przyjęć, autorzy dokumentów i prefiksy numeracji
    ---------------------------------------------------------------------------
    CREATE TABLE #Wh
    (
        WarehouseId uniqueidentifier NOT NULL PRIMARY KEY,
        IsHub bit NOT NULL,
        LocationId uniqueidentifier NOT NULL,
        Idx int NOT NULL,
        Prefix nvarchar(40) NOT NULL,
        ManagerId uniqueidentifier NOT NULL,
        WorkerId uniqueidentifier NOT NULL
    );

    INSERT #Wh (WarehouseId, IsHub, LocationId, Idx, Prefix, ManagerId, WorkerId)
    SELECT w.Id, w.IsHub, l.Id, ROW_NUMBER() OVER (ORDER BY w.Name),
           COALESCE(
               (SELECT TOP (1) LEFT(n.Number, CHARINDEX(N'/', n.Number) - 1)
                FROM (SELECT Number, CreatedOnUtc FROM dbo.Shipments WHERE SourceWarehouseId = w.Id
                      UNION ALL
                      SELECT Number, CreatedOnUtc FROM dbo.PurchaseOrders WHERE WarehouseId = w.Id) n
                WHERE CHARINDEX(N'/', n.Number) > 1
                ORDER BY n.CreatedOnUtc DESC),
               UPPER(LEFT(REPLACE(REPLACE(REPLACE(
                   TRANSLATE(h.Head, N'ąćęłńóśźżĄĆĘŁŃÓŚŹŻ', N'acelnoszzACELNOSZZ'), N' ', N''), N'.', N''), N'-', N''), 16))),
           ISNULL(
               (SELECT TOP (1) u.Id FROM dbo.Users u JOIN dbo.Roles r ON r.Id = u.RoleId
                WHERE u.WarehouseId = w.Id AND r.Name = N'Kierownik' ORDER BY u.Login),
               @Admin),
           COALESCE(
               (SELECT TOP (1) u.Id FROM dbo.Users u JOIN dbo.Roles r ON r.Id = u.RoleId
                WHERE u.WarehouseId = w.Id AND r.Name = N'Pracownik' ORDER BY u.Login),
               (SELECT TOP (1) u.Id FROM dbo.Users u JOIN dbo.Roles r ON r.Id = u.RoleId
                WHERE u.WarehouseId = w.Id AND r.Name = N'Kierownik' ORDER BY u.Login),
               @Admin)
    FROM dbo.Warehouses w
    CROSS APPLY
    (
        SELECT TOP (1) x.Id
        FROM dbo.Locations x
        WHERE x.WarehouseId = w.Id
        ORDER BY CASE WHEN x.LocationCode = N'REC-01' THEN 0 ELSE 1 END, x.LocationCode
    ) l
    CROSS APPLY
    (
        SELECT MIN(s.Pos) AS Pos
        FROM (VALUES (CHARINDEX(N' – ', w.Name)), (CHARINDEX(N' - ', w.Name)), (CHARINDEX(N' — ', w.Name))) AS s (Pos)
        WHERE s.Pos > 0
    ) cut
    CROSS APPLY (SELECT CASE WHEN cut.Pos IS NULL THEN w.Name ELSE LEFT(w.Name, cut.Pos - 1) END AS Head) h;

    IF NOT EXISTS (SELECT 1 FROM #Wh WHERE WarehouseId = @Hub)
        THROW 50004, N'Magazyn przeładunkowy nie ma lokalizacji.', 1;

    IF NOT EXISTS (SELECT 1 FROM #Wh WHERE IsHub = 0)
        THROW 50005, N'Brak zwykłego magazynu z lokalizacją.', 1;

    DECLARE @HubManager uniqueidentifier = (SELECT ManagerId FROM #Wh WHERE WarehouseId = @Hub);
    DECLARE @HubWorker uniqueidentifier = (SELECT WorkerId FROM #Wh WHERE WarehouseId = @Hub);

    CREATE TABLE #Supplier (Idx int NOT NULL PRIMARY KEY, ContractorId uniqueidentifier NOT NULL);

    INSERT #Supplier (Idx, ContractorId)
    SELECT ROW_NUMBER() OVER (ORDER BY c.Name) - 1, c.Id
    FROM dbo.Contractors c
    WHERE EXISTS (SELECT 1 FROM dbo.PurchaseOrders o WHERE o.ContractorId = c.Id)
       OR NOT EXISTS (SELECT 1 FROM dbo.PurchaseOrders);

    DECLARE @SupplierCount int = (SELECT COUNT(*) FROM #Supplier);

    ---------------------------------------------------------------------------
    -- Fale: start w każdy dzień roboczy od 96 dni wstecz, do 7 dni sprzedaży, ostatnia sprzedaż najpóźniej wczoraj.
    -- Krótsze fale z ostatnich dni dostają proporcjonalnie mniej towaru, żeby koniec okresu nie był sztucznie zawyżony.
    ---------------------------------------------------------------------------
    CREATE TABLE #Wave (C int NOT NULL PRIMARY KEY, StartDay date NOT NULL, Len int NOT NULL);

    ;WITH n AS
    (
        SELECT TOP (95) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) - 1 AS I
        FROM sys.all_objects
    )
    INSERT #Wave (C, StartDay, Len)
    SELECT ROW_NUMBER() OVER (ORDER BY d.StartDay) - 1, d.StartDay,
           CASE WHEN DATEDIFF(DAY, d.StartDay, @Today) < 7 THEN DATEDIFF(DAY, d.StartDay, @Today) ELSE 7 END
    FROM n
    CROSS APPLY (SELECT DATEADD(DAY, -96 + n.I, @Today) AS StartDay) d
    WHERE DATEDIFF(DAY, '19000101', d.StartDay) % 7 < 5;

    ---------------------------------------------------------------------------
    -- Co i ile każdy magazyn dostaje w fali; pojedyncze sztuki schodzą wydaniem wewnętrznym
    ---------------------------------------------------------------------------
    CREATE TABLE #Pick
    (
        C int NOT NULL,
        WarehouseId uniqueidentifier NOT NULL,
        ProductId uniqueidentifier NOT NULL,
        Qty int NOT NULL,
        IssueQty int NOT NULL,
        PRIMARY KEY (C, WarehouseId, ProductId)
    );

    INSERT #Pick (C, WarehouseId, ProductId, Qty, IssueQty)
    SELECT c.C, w.WarehouseId, p.Id, q.Qty,
           CASE WHEN q.Qty >= 3 AND r.H3 % 100 < 4 THEN 1 ELSE 0 END
    FROM #Wave c
    CROSS JOIN #Wh w
    CROSS JOIN dbo.Products p
    CROSS APPLY (SELECT CONCAT(p.Sku, N'|', w.Idx, N'|', c.StartDay) AS K) k
    CROSS APPLY
    (
        SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', k.K + N'|pick'), 1, 3)) AS H1,
               CONVERT(int, SUBSTRING(HASHBYTES('SHA1', k.K + N'|qty'), 1, 3)) AS H2,
               CONVERT(int, SUBSTRING(HASHBYTES('SHA1', k.K + N'|issue'), 1, 3)) AS H3
    ) r
    CROSS APPLY
    (
        SELECT CASE
                   WHEN p.SalePrice < 100 THEN 4 + r.H2 % 12
                   WHEN p.SalePrice < 600 THEN 2 + r.H2 % 6
                   WHEN p.SalePrice < 2500 THEN 1 + r.H2 % 4
                   ELSE 1 + r.H2 % 2
               END AS Qty
    ) q
    WHERE p.IsActive = 1
      AND p.SalePrice > 0
      AND r.H1 % 100 < (CASE WHEN w.IsHub = 1 THEN 6 ELSE 13 END + c.C / 12) * (c.Len - 1) / 6.0
      AND NOT EXISTS
      (
          SELECT 1
          FROM dbo.StockMovements m
          WHERE m.ProductId = p.Id
            AND m.CreatedOnUtc >= CAST(c.StartDay AS datetime2)
            AND m.CreatedOnUtc < DATEADD(DAY, c.Len, CAST(c.StartDay AS datetime2))
      );

    ---------------------------------------------------------------------------
    -- Dokumenty: ZZ w magazynie przeładunkowym, MM do magazynów, SW i RW w każdym magazynie
    ---------------------------------------------------------------------------
    CREATE TABLE #Doc
    (
        DocId uniqueidentifier NOT NULL PRIMARY KEY,
        Kind varchar(10) NOT NULL,
        Code char(2) NOT NULL,
        C int NOT NULL,
        Slot int NULL,
        OwnerWh uniqueidentifier NOT NULL,
        DstWh uniqueidentifier NULL,
        SellWh uniqueidentifier NULL,
        At datetime2 NOT NULL,
        RecvAt datetime2 NULL,
        Num int NULL,
        Number nvarchar(50) NULL
    );
    CREATE TABLE #Line (DocId uniqueidentifier NOT NULL, ProductId uniqueidentifier NOT NULL, Qty decimal(18,3) NOT NULL);

    INSERT #Doc (DocId, Kind, Code, C, OwnerWh, At, RecvAt)
    SELECT NEWID(), 'PO', 'ZZ', c.C, @Hub,
           DATEADD(MINUTE, 6 * 60 + 30 + r.H % 50, CAST(c.StartDay AS datetime2)),
           DATEADD(MINUTE, 8 * 60 + r.H % 40, CAST(c.StartDay AS datetime2))
    FROM #Wave c
    CROSS APPLY (SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(c.StartDay, N'|po')), 1, 3)) AS H) r
    WHERE EXISTS (SELECT 1 FROM #Pick p WHERE p.C = c.C);

    INSERT #Line (DocId, ProductId, Qty)
    SELECT d.DocId, p.ProductId, SUM(p.Qty)
    FROM #Doc d
    JOIN #Pick p ON p.C = d.C
    WHERE d.Kind = 'PO'
    GROUP BY d.DocId, p.ProductId;

    INSERT #Doc (DocId, Kind, Code, C, OwnerWh, DstWh, At, RecvAt)
    SELECT NEWID(), 'SHIP', 'MM', c.C, @Hub, w.WarehouseId,
           DATEADD(MINUTE, 9 * 60 + 20 * w.Idx + r.H % 15, CAST(c.StartDay AS datetime2)),
           DATEADD(MINUTE, 24 * 60 + 8 * 60 + 10 * w.Idx + r.H % 50, CAST(c.StartDay AS datetime2))
    FROM #Wave c
    CROSS JOIN #Wh w
    CROSS APPLY (SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(c.StartDay, N'|', w.Idx, N'|ship')), 1, 3)) AS H) r
    WHERE w.IsHub = 0
      AND EXISTS (SELECT 1 FROM #Pick p WHERE p.C = c.C AND p.WarehouseId = w.WarehouseId);

    INSERT #Line (DocId, ProductId, Qty)
    SELECT d.DocId, p.ProductId, p.Qty
    FROM #Doc d
    JOIN #Pick p ON p.C = d.C AND p.WarehouseId = d.DstWh
    WHERE d.Kind = 'SHIP';

    INSERT #Doc (DocId, Kind, Code, C, OwnerWh, At)
    SELECT NEWID(), 'ISSUE', 'RW', c.C, w.WarehouseId,
           DATEADD(MINUTE, 24 * 60 + 14 * 60 + r.H % 120, CAST(c.StartDay AS datetime2))
    FROM #Wave c
    CROSS JOIN #Wh w
    CROSS APPLY (SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(c.StartDay, N'|', w.Idx, N'|rw')), 1, 3)) AS H) r
    WHERE EXISTS (SELECT 1 FROM #Pick p WHERE p.C = c.C AND p.WarehouseId = w.WarehouseId AND p.IssueQty > 0);

    INSERT #Line (DocId, ProductId, Qty)
    SELECT d.DocId, p.ProductId, p.IssueQty
    FROM #Doc d
    JOIN #Pick p ON p.C = d.C AND p.WarehouseId = d.OwnerWh AND p.IssueQty > 0
    WHERE d.Kind = 'ISSUE';

    CREATE TABLE #Sale
    (
        C int NOT NULL,
        WarehouseId uniqueidentifier NOT NULL,
        Slot int NOT NULL,
        ProductId uniqueidentifier NOT NULL,
        Qty int NOT NULL
    );

    INSERT #Sale (C, WarehouseId, Slot, ProductId, Qty)
    SELECT p.C, p.WarehouseId, s.Slot, p.ProductId, SUM(q.PartQty)
    FROM #Pick p
    JOIN #Wave c ON c.C = p.C
    JOIN #Wh w ON w.WarehouseId = p.WarehouseId
    JOIN dbo.Products pr ON pr.Id = p.ProductId
    CROSS APPLY (SELECT p.Qty - p.IssueQty AS SellQty) sq
    CROSS APPLY (SELECT CASE WHEN sq.SellQty >= 6 THEN 3 WHEN sq.SellQty >= 2 THEN 2 ELSE 1 END AS Parts) parts
    JOIN (VALUES (1), (2), (3)) AS j (J) ON j.J <= parts.Parts
    CROSS APPLY (SELECT sq.SellQty / parts.Parts + CASE WHEN j.J = 1 THEN sq.SellQty % parts.Parts ELSE 0 END AS PartQty) q
    CROSS APPLY
    (
        SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(pr.Sku, N'|', w.Idx, N'|', c.StartDay, N'|', j.J, N'|slot')), 1, 3))
               % (1 + (CASE WHEN w.IsHub = 1 THEN 4 ELSE 10 END) * (c.Len - 1) / 6) AS Slot
    ) s
    GROUP BY p.C, p.WarehouseId, s.Slot, p.ProductId;

    -- Sprzedaż trwa od drugiego dnia fali: w oddziale po odbiorze wysyłki, a w ostatnim dniu fali najpóźniej do 15:00.
    INSERT #Doc (DocId, Kind, Code, C, Slot, OwnerWh, SellWh, At)
    SELECT NEWID(), 'SO', 'SW', o.C, o.Slot, @Hub, o.WarehouseId,
           DATEADD(MINUTE, (1 + r.H1 % (c.Len - 1)) * 24 * 60 + 10 * 60 + r.H2 % 300, CAST(c.StartDay AS datetime2))
    FROM (SELECT DISTINCT C, WarehouseId, Slot FROM #Sale) o
    JOIN #Wave c ON c.C = o.C
    JOIN #Wh w ON w.WarehouseId = o.WarehouseId
    CROSS APPLY
    (
        SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(w.Idx, N'|', c.StartDay, N'|', o.Slot, N'|day')), 1, 3)) AS H1,
               CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(w.Idx, N'|', c.StartDay, N'|', o.Slot, N'|time')), 1, 3)) AS H2
    ) r;

    INSERT #Line (DocId, ProductId, Qty)
    SELECT d.DocId, s.ProductId, s.Qty
    FROM #Doc d
    JOIN #Sale s ON s.C = d.C AND s.WarehouseId = d.SellWh AND s.Slot = d.Slot
    WHERE d.Kind = 'SO';

    -- Zamówienia sklepu anulowane przed przyjęciem: bez magazynu i bez ruchu na stanie.
    INSERT #Doc (DocId, Kind, Code, C, Slot, OwnerWh, At)
    SELECT NEWID(), 'SOX', 'SW', c.C, w.Idx, @Hub,
           DATEADD(MINUTE, (r.H / 100 % c.Len) * 24 * 60 + 9 * 60 + r.H % 480, CAST(c.StartDay AS datetime2))
    FROM #Wave c
    CROSS JOIN #Wh w
    CROSS APPLY (SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CONCAT(c.StartDay, N'|', w.Idx, N'|cancel')), 1, 3)) AS H) r
    WHERE r.H % 100 < 35;

    INSERT #Line (DocId, ProductId, Qty)
    SELECT d.DocId, x.Id, 1 + x.Rn % 2
    FROM #Doc d
    JOIN #Wave c ON c.C = d.C
    CROSS APPLY
    (
        SELECT TOP (2) p.Id, ROW_NUMBER() OVER (ORDER BY HASHBYTES('SHA1', CONCAT(p.Sku, N'|', c.StartDay, N'|', d.Slot))) AS Rn
        FROM dbo.Products p
        WHERE p.IsActive = 1 AND p.SalePrice > 0
        ORDER BY HASHBYTES('SHA1', CONCAT(p.Sku, N'|', c.StartDay, N'|', d.Slot))
    ) x
    WHERE d.Kind = 'SOX';

    IF NOT EXISTS (SELECT 1 FROM #Doc WHERE Kind = 'PO')
        THROW 50006, N'Brak produktów do zasilenia statystyk (każdy ma już ruchy w całym okresie).', 1;

    ---------------------------------------------------------------------------
    -- Numeracja dokumentów w formacie aplikacji: <ODDZIAŁ>/<typ>/<rok>/<000001>
    ---------------------------------------------------------------------------
    ;WITH ranked AS
    (
        SELECT d.DocId, YEAR(d.At) AS Yr,
               ROW_NUMBER() OVER (PARTITION BY d.OwnerWh, d.Code, YEAR(d.At) ORDER BY d.At, d.DocId) AS Rn
        FROM #Doc d
    )
    UPDATE d
    SET Num = r.Rn + ISNULL(s.LastNumber, 0),
        Number = w.Prefix + N'/' + d.Code + N'/' + CAST(r.Yr AS nvarchar(4)) + N'/'
                 + RIGHT(N'000000' + CAST(r.Rn + ISNULL(s.LastNumber, 0) AS nvarchar(10)), 6)
    FROM #Doc d
    JOIN ranked r ON r.DocId = d.DocId
    JOIN #Wh w ON w.WarehouseId = d.OwnerWh
    LEFT JOIN dbo.DocumentNumberSequences s
        ON s.WarehouseId = d.OwnerWh AND s.DocumentType = d.Code AND s.Year = r.Yr;

    IF EXISTS (SELECT 1 FROM #Doc d JOIN dbo.PurchaseOrders x ON x.Number = d.Number WHERE d.Kind = 'PO')
        OR EXISTS (SELECT 1 FROM #Doc d JOIN dbo.Shipments x ON x.Number = d.Number WHERE d.Kind = 'SHIP')
        OR EXISTS (SELECT 1 FROM #Doc d JOIN dbo.StorefrontOrders x ON x.Number = d.Number WHERE d.Kind IN ('SO', 'SOX'))
        OR EXISTS (SELECT 1 FROM #Doc d JOIN dbo.WarehouseOperations x ON x.Number = d.Number WHERE d.Kind = 'ISSUE')
        THROW 50007, N'Wyliczony numer dokumentu już istnieje - przerwano.', 1;

    MERGE dbo.DocumentNumberSequences AS t
    USING (SELECT OwnerWh, Code, YEAR(At) AS Yr, MAX(Num) AS LastNum FROM #Doc GROUP BY OwnerWh, Code, YEAR(At)) AS s
        ON t.WarehouseId = s.OwnerWh AND t.DocumentType = s.Code AND t.Year = s.Yr
    WHEN MATCHED THEN UPDATE SET LastNumber = s.LastNum, UpdatedOnUtc = @Now
    WHEN NOT MATCHED THEN INSERT (Id, WarehouseId, DocumentType, Year, LastNumber, UpdatedOnUtc)
        VALUES (NEWID(), s.OwnerWh, s.Code, s.Yr, s.LastNum, @Now);

    ---------------------------------------------------------------------------
    -- Rekordy dokumentów
    ---------------------------------------------------------------------------
    INSERT dbo.PurchaseOrders (Id, Number, WarehouseId, ContractorId, CreatedByUserId, CreatedOnUtc, ApprovedByUserId, ApprovedOnUtc,
                               ReceivedByUserId, ReceivedOnUtc, InvoiceNumber, PaperDocumentNumber, Notes, Status)
    SELECT d.DocId, d.Number, d.OwnerWh, s.ContractorId, @HubManager, d.At, @HubManager, DATEADD(MINUTE, 20, d.At), @HubWorker, d.RecvAt,
           N'FV/' + FORMAT(d.At, 'yyyy/MM') + N'/' + RIGHT(N'0000' + CAST(100 + d.Num * 7 AS nvarchar(10)), 4),
           N'PZ/' + FORMAT(d.At, 'yyyy') + N'/' + RIGHT(N'0000' + CAST(d.Num AS nvarchar(10)), 4),
           N'STATS-90', 3
    FROM #Doc d
    JOIN #Supplier s ON s.Idx = d.C % @SupplierCount
    WHERE d.Kind = 'PO';

    INSERT dbo.PurchaseOrderItems (Id, PurchaseOrderId, ProductId, Barcode, Quantity, UnitPrice)
    SELECT NEWID(), l.DocId, l.ProductId, ISNULL(p.Barcode, p.Sku), l.Qty, p.PurchasePrice
    FROM #Line l
    JOIN #Doc d ON d.DocId = l.DocId AND d.Kind = 'PO'
    JOIN dbo.Products p ON p.Id = l.ProductId;

    INSERT dbo.Shipments (Id, Number, SourceWarehouseId, DestinationWarehouseId, CreatedByUserId, CreatedOnUtc,
                          ApprovedByUserId, ApprovedOnUtc, PackedByUserId, PackedOnUtc, SentByUserId, SentOnUtc,
                          ReceivedByUserId, ReceivedOnUtc, Status)
    SELECT d.DocId, d.Number, d.OwnerWh, d.DstWh, dst.ManagerId, d.At, @HubManager, DATEADD(MINUTE, 15, d.At), @HubWorker, DATEADD(MINUTE, 45, d.At),
           @HubManager, DATEADD(MINUTE, 60, d.At), dst.WorkerId, d.RecvAt, 4
    FROM #Doc d
    JOIN #Wh dst ON dst.WarehouseId = d.DstWh
    WHERE d.Kind = 'SHIP';

    INSERT dbo.ShipmentItems (Id, ShipmentId, ProductId, Barcode, Quantity)
    SELECT NEWID(), l.DocId, l.ProductId, ISNULL(p.Barcode, p.Sku), l.Qty
    FROM #Line l
    JOIN #Doc d ON d.DocId = l.DocId AND d.Kind = 'SHIP'
    JOIN dbo.Products p ON p.Id = l.ProductId;

    INSERT dbo.WarehouseOperations (Id, Number, Type, Status, WarehouseId, CreatedByUserId, CreatedOnUtc, CompletedByUserId, CompletedOnUtc, Notes)
    SELECT d.DocId, d.Number, 2, 1, d.OwnerWh, w.WorkerId, d.At, w.WorkerId, d.At, N'Uszkodzenie w transporcie, zwrot do serwisu'
    FROM #Doc d
    JOIN #Wh w ON w.WarehouseId = d.OwnerWh
    WHERE d.Kind = 'ISSUE';

    INSERT dbo.WarehouseOperationItems (Id, WarehouseOperationId, ProductId, SourceLocationId, DestinationLocationId, Quantity, TargetQuantity)
    SELECT NEWID(), l.DocId, l.ProductId, w.LocationId, NULL, l.Qty, NULL
    FROM #Line l
    JOIN #Doc d ON d.DocId = l.DocId AND d.Kind = 'ISSUE'
    JOIN #Wh w ON w.WarehouseId = d.OwnerWh;

    -- Zamówienia z wczoraj mogą być spakowane, ale jeszcze nienadane (status 3); starsze są nadane (5), anulowane mają status 4.
    INSERT dbo.StorefrontOrders (Id, Number, TrackingToken, Name, Email, Phone, DeliveryAddress,
                                 Notes, AssignedWarehouseId, Status, CreatedOnUtc, AcceptedOnUtc, CompletedOnUtc,
                                 AcceptedByUserId, PackedByUserId, ShippedByUserId, ShippedOnUtc, CarrierName, CarrierTrackingNumber)
    SELECT d.DocId, d.Number,
           LOWER(CONVERT(varchar(64), HASHBYTES('SHA2_256', CAST(d.DocId AS varchar(36)) + CAST(NEWID() AS varchar(36))), 2)),
           cu.Name, N'klient' + CAST(1000 + r.H % 700 AS nvarchar(10)) + N'@example.com', NULL, ci.City,
           N'STATS-90', d.SellWh, st.Status, d.At,
           CASE WHEN st.Status <> 4 THEN DATEADD(MINUTE, 15 + r.H % 30, d.At) END,
           CASE WHEN st.Status <> 4 THEN DATEADD(MINUTE, 90, d.At) END,
           CASE WHEN st.Status <> 4 THEN w.ManagerId END,
           CASE WHEN st.Status <> 4 THEN w.WorkerId END,
           CASE WHEN st.Status = 5 THEN w.WorkerId END,
           CASE WHEN st.Status = 5 THEN DATEADD(MINUTE, 180 + r.H % 120, d.At) END,
           CASE WHEN st.Status = 5 THEN ca.Carrier END,
           CASE WHEN st.Status = 5 THEN N'PL' + RIGHT(N'000000000' + CAST(r.H % 1000000000 AS nvarchar(10)), 9) END
    FROM #Doc d
    LEFT JOIN #Wh w ON w.WarehouseId = d.SellWh
    CROSS APPLY (SELECT CONVERT(int, SUBSTRING(HASHBYTES('SHA1', CAST(d.DocId AS varchar(36))), 1, 3)) AS H) r
    CROSS APPLY
    (
        SELECT CASE
                   WHEN d.Kind = 'SOX' THEN 4
                   WHEN CAST(d.At AS date) = DATEADD(DAY, -1, @Today) AND r.H % 2 = 0 THEN 3
                   ELSE 5
               END AS Status
    ) st
    JOIN (VALUES
        (0, N'Anna Kowalska'), (1, N'Piotr Nowak'), (2, N'Katarzyna Wiśniewska'), (3, N'Tomasz Wójcik'),
        (4, N'Agnieszka Kamińska'), (5, N'Marcin Lewandowski'), (6, N'Magdalena Zielińska'), (7, N'Paweł Szymański'),
        (8, N'Joanna Woźniak'), (9, N'Krzysztof Dąbrowski'), (10, N'Monika Kozłowska'), (11, N'Michał Jankowski'),
        (12, N'Ewa Mazur'), (13, N'Jakub Krawczyk'), (14, N'Natalia Piotrowska'), (15, N'Adam Grabowski'),
        (16, N'Barbara Pawłowska'), (17, N'Łukasz Michalski'), (18, N'Aleksandra Król'), (19, N'Mateusz Wieczorek'),
        (20, N'Karolina Jabłońska'), (21, N'Grzegorz Wróbel'), (22, N'Dorota Nowakowska'), (23, N'Rafał Majewski')) AS cu (I, Name)
        ON cu.I = r.H % 24
    JOIN (VALUES
        (0, N'Kraków'), (1, N'Warszawa'), (2, N'Poznań'), (3, N'Gdańsk'), (4, N'Wrocław'),
        (5, N'Łódź'), (6, N'Katowice'), (7, N'Lublin'), (8, N'Rzeszów'), (9, N'Szczecin'), (10, N'Bydgoszcz')) AS ci (I, City)
        ON ci.I = (r.H / 24) % 11
    JOIN (VALUES (0, N'InPost'), (1, N'DPD'), (2, N'DHL')) AS ca (I, Carrier)
        ON ca.I = (r.H / 264) % 3
    WHERE d.Kind IN ('SO', 'SOX');

    INSERT dbo.StorefrontOrderItems (Id, StorefrontOrderId, ProductId, Quantity, UnitPrice)
    SELECT NEWID(), l.DocId, l.ProductId, l.Qty, p.SalePrice
    FROM #Line l
    JOIN #Doc d ON d.DocId = l.DocId AND d.Kind IN ('SO', 'SOX')
    JOIN dbo.Products p ON p.Id = l.ProductId;

    ---------------------------------------------------------------------------
    -- Zdarzenia magazynowe -> księga ruchów i strumień historii
    ---------------------------------------------------------------------------
    CREATE TABLE #Ev
    (
        Ord int IDENTITY(1,1) PRIMARY KEY,
        At datetime2 NOT NULL, WarehouseId uniqueidentifier NOT NULL, LocationId uniqueidentifier NOT NULL,
        ProductId uniqueidentifier NOT NULL, Change decimal(18,3) NOT NULL, Type int NOT NULL,
        SourceType nvarchar(50) NOT NULL, SourceId uniqueidentifier NOT NULL, SourceNumber nvarchar(50) NOT NULL,
        UserId uniqueidentifier NOT NULL, Notes nvarchar(200) NULL
    );

    ;WITH ev AS
    (
        SELECT d.RecvAt AS At, d.OwnerWh AS WarehouseId, l.ProductId, l.Qty AS Change, 12 AS Type,
               N'PurchaseOrder' AS SourceType, d.DocId AS SourceId, d.Number AS SourceNumber, 0 AS ByManager,
               N'Przyjęcie dostawy z zamówienia zewnętrznego' AS Notes
        FROM #Doc d JOIN #Line l ON l.DocId = d.DocId WHERE d.Kind = 'PO'
        UNION ALL
        SELECT DATEADD(MINUTE, 60, d.At), d.OwnerWh, l.ProductId, -l.Qty, 2, N'Shipment', d.DocId, d.Number, 1, N'Wysyłka do innego magazynu'
        FROM #Doc d JOIN #Line l ON l.DocId = d.DocId WHERE d.Kind = 'SHIP'
        UNION ALL
        SELECT d.RecvAt, d.DstWh, l.ProductId, l.Qty, 3, N'Shipment', d.DocId, d.Number, 0, N'Przyjęcie wysyłki'
        FROM #Doc d JOIN #Line l ON l.DocId = d.DocId WHERE d.Kind = 'SHIP'
        UNION ALL
        SELECT d.At, d.OwnerWh, l.ProductId, -l.Qty, 9, N'WarehouseOperation', d.DocId, d.Number, 0, N'Wydanie wewnętrzne'
        FROM #Doc d JOIN #Line l ON l.DocId = d.DocId WHERE d.Kind = 'ISSUE'
        UNION ALL
        SELECT DATEADD(MINUTE, 90, d.At), d.SellWh, l.ProductId, -l.Qty, 2, N'StorefrontOrder', d.DocId, d.Number, 0, N'Spakowanie zamówienia.'
        FROM #Doc d JOIN #Line l ON l.DocId = d.DocId WHERE d.Kind = 'SO'
    )
    INSERT #Ev (At, WarehouseId, LocationId, ProductId, Change, Type, SourceType, SourceId, SourceNumber, UserId, Notes)
    SELECT ev.At, ev.WarehouseId, w.LocationId, ev.ProductId, ev.Change, ev.Type, ev.SourceType, ev.SourceId, ev.SourceNumber,
           CASE WHEN ev.ByManager = 1 THEN w.ManagerId ELSE w.WorkerId END, ev.Notes
    FROM ev
    JOIN #Wh w ON w.WarehouseId = ev.WarehouseId
    ORDER BY ev.At, ev.SourceNumber, ev.Type, ev.ProductId;

    -- Saldo ruchu = saldo z księgi w chwili ruchu + narastająca suma zmian ze wszystkich fal tego produktu.
    CREATE TABLE #Base
    (
        LocationId uniqueidentifier NOT NULL, ProductId uniqueidentifier NOT NULL, C int NOT NULL, Base decimal(18,3) NOT NULL,
        PRIMARY KEY (LocationId, ProductId, C)
    );

    INSERT #Base (LocationId, ProductId, C, Base)
    SELECT k.LocationId, k.ProductId, k.C,
           COALESCE(
               (SELECT TOP (1) m.QuantityAfter FROM dbo.StockMovements m
                WHERE m.LocationId = k.LocationId AND m.ProductId = k.ProductId AND m.CreatedOnUtc < CAST(c.StartDay AS datetime2)
                ORDER BY m.CreatedOnUtc DESC),
               (SELECT TOP (1) m.QuantityBefore FROM dbo.StockMovements m
                WHERE m.LocationId = k.LocationId AND m.ProductId = k.ProductId AND m.CreatedOnUtc >= CAST(c.StartDay AS datetime2)
                ORDER BY m.CreatedOnUtc),
               (SELECT TOP (1) i.Quantity FROM dbo.Inventory i WHERE i.LocationId = k.LocationId AND i.ProductId = k.ProductId),
               0)
    FROM (SELECT DISTINCT e.LocationId, e.ProductId, d.C FROM #Ev e JOIN #Doc d ON d.DocId = e.SourceId) k
    JOIN #Wave c ON c.C = k.C;

    CREATE TABLE #Run (Ord int PRIMARY KEY, Before decimal(18,3), After decimal(18,3));

    INSERT #Run (Ord, Before, After)
    SELECT e.Ord,
           b.Base + ISNULL(SUM(e.Change) OVER (PARTITION BY e.LocationId, e.ProductId ORDER BY e.Ord
                                               ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0),
           b.Base + SUM(e.Change) OVER (PARTITION BY e.LocationId, e.ProductId ORDER BY e.Ord)
    FROM #Ev e
    JOIN #Doc d ON d.DocId = e.SourceId
    JOIN #Base b ON b.LocationId = e.LocationId AND b.ProductId = e.ProductId AND b.C = d.C;

    IF EXISTS (SELECT 1 FROM #Run WHERE After < 0 OR Before < 0)
        THROW 50008, N'Dane statystyczne doprowadziłyby do ujemnego stanu - przerwano.', 1;

    IF EXISTS (SELECT 1 FROM #Ev e JOIN #Doc d ON d.DocId = e.SourceId
               GROUP BY e.LocationId, e.ProductId, d.C HAVING SUM(e.Change) <> 0)
        THROW 50009, N'Fala nie bilansuje się do zera - przerwano.', 1;

    INSERT dbo.StockMovements (Id, WarehouseId, LocationId, ProductId, InventoryId, Type, QuantityBefore, QuantityChange, QuantityAfter,
                               ReservedQuantityBefore, ReservedQuantityChange, ReservedQuantityAfter,
                               SourceType, SourceId, SourceNumber, CreatedByUserId, CreatedOnUtc, Notes)
    SELECT NEWID(), e.WarehouseId, e.LocationId, e.ProductId, i.Id, e.Type, r.Before, e.Change, r.After,
           0, 0, 0, e.SourceType, e.SourceId, e.SourceNumber, e.UserId, e.At, e.Notes
    FROM #Ev e
    JOIN #Run r ON r.Ord = e.Ord
    LEFT JOIN dbo.Inventory i ON i.ProductId = e.ProductId AND i.LocationId = e.LocationId;

    ---------------------------------------------------------------------------
    -- Outbox historii (przetwarza go API): zmiany stanów i zdarzenia wysyłek
    ---------------------------------------------------------------------------
    INSERT dbo.HistoryOutboxMessages (Id, EntityType, Payload, CreatedOnUtc, ProcessedOnUtc)
    SELECT h.Id, N'InventoryHistory',
           (SELECT h.Id AS Id, i.Id AS ItemId, e.ProductId AS ProductId, e.LocationId AS LocationId, r.After AS Quantity,
                   CAST(0 AS decimal(18,3)) AS ReservedQuantity, e.SourceId AS AggregateId, e.Change AS QuantityChange,
                   CONVERT(varchar(33), e.At, 126) AS CreatedOn
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
           e.At, NULL
    FROM #Ev e
    JOIN #Run r ON r.Ord = e.Ord
    LEFT JOIN dbo.Inventory i ON i.ProductId = e.ProductId AND i.LocationId = e.LocationId
    CROSS APPLY (SELECT NEWID() AS Id) h;

    INSERT dbo.HistoryOutboxMessages (Id, EntityType, Payload, CreatedOnUtc, ProcessedOnUtc)
    SELECT h.Id, N'ShipmentHistory',
           (SELECT h.Id AS Id, d.DocId AS ShipmentId, ev.EventType AS EventType, d.OwnerWh AS SourceWarehouseId,
                   d.DstWh AS DestinationWarehouseId, ev.UserId AS UserId, CONVERT(varchar(33), ev.EventAt, 126) AS CreatedOnUtc,
                   ev.Details AS Details
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
           ev.EventAt, NULL
    FROM #Doc d
    JOIN #Wh dst ON dst.WarehouseId = d.DstWh
    CROSS APPLY (VALUES
        (N'requested',  d.At,                       dst.ManagerId, N'Złożono prośbę o wysyłkę ' + d.Number),
        (N'accepted',   DATEADD(MINUTE, 15, d.At),  @HubManager,   N'Zaakceptowano prośbę ' + d.Number),
        (N'packed',     DATEADD(MINUTE, 45, d.At),  @HubWorker,    N'Spakowano wysyłkę ' + d.Number),
        (N'approved',   DATEADD(MINUTE, 60, d.At),  @HubManager,   N'Wysłano wysyłkę ' + d.Number),
        (N'in_transit', DATEADD(MINUTE, 120, d.At), @HubManager,   N'Towar w drodze'),
        (N'received',   d.RecvAt,                   dst.WorkerId,  N'Przyjęto wysyłkę ' + d.Number)) AS ev (EventType, EventAt, UserId, Details)
    CROSS APPLY (SELECT NEWID() AS Id) h
    WHERE d.Kind = 'SHIP';

    COMMIT TRANSACTION;

    SELECT N'Dokumenty' AS Podsumowanie,
           CASE d.Kind WHEN 'SOX' THEN N'SW anulowane' ELSE CAST(d.Code AS nvarchar(20)) END AS Typ, COUNT(*) AS Liczba
    FROM #Doc d
    GROUP BY CASE d.Kind WHEN 'SOX' THEN N'SW anulowane' ELSE CAST(d.Code AS nvarchar(20)) END
    UNION ALL SELECT N'Ruchy magazynowe', N'', COUNT(*) FROM #Ev
    UNION ALL SELECT N'Wpisy outbox do przeniesienia', N'', COUNT(*) FROM dbo.HistoryOutboxMessages WHERE ProcessedOnUtc IS NULL;

    DROP TABLE #Run, #Base, #Ev, #Sale, #Line, #Doc, #Pick, #Wave, #Supplier, #Wh;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
