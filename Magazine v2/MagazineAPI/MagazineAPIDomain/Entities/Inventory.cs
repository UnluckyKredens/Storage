namespace MagazineAPIDomain.Entities;

public class Inventory
{
    public byte[] RowVersion { get; set; } = [];
    public Guid Id { get; set; }
    public Guid ProductId { get; set; }
    public Guid LocationId { get; set; }
    public decimal Quantity { get; set; }
    public decimal ReservedQuantity { get; set; }
    public decimal AvailableQuantity { get; private set; }

    /// <summary>
    /// Wolna ilość liczona w pamięci. W ścieżkach zapisu używaj jej zamiast <see cref="AvailableQuantity"/>:
    /// to kolumna wyliczana przez bazę, odświeżana dopiero po zapisie, więc w trakcie operacji bywa nieaktualna.
    /// </summary>
    public decimal FreeQuantity => Quantity - ReservedQuantity;

    public Product Product { get; set; } = null!;
    public Location Location { get; set; } = null!;
}
