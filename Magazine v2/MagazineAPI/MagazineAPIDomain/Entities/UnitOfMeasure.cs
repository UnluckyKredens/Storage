namespace MagazineAPIDomain.Entities;

public class UnitOfMeasure
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Symbol { get; set; } = string.Empty;
    public bool AllowsFraction { get; set; }

    public ICollection<Product> Products { get; set; } = new List<Product>();
}
