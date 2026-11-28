using MagazineAPIApplication.Common.Exceptions;

namespace MagazineAPIApplication.Common;

public static class QuantityRules
{
    public const decimal MaxQuantity = 1_000_000m;
    private const int MaxDecimalPlaces = 3;

    public static void Ensure(decimal quantity, bool allowsFraction, bool allowZero = false)
    {
        if (quantity < 0 || (!allowZero && quantity == 0))
            throw new CommandValidationException("Ilość musi być większa od zera.");
        if (quantity > MaxQuantity)
            throw new CommandValidationException($"Ilość nie może przekraczać {MaxQuantity.ToString("N0", System.Globalization.CultureInfo.GetCultureInfo("pl-PL")).Replace('\u00A0', '.')}.");
        if (decimal.Round(quantity, MaxDecimalPlaces) != quantity)
            throw new CommandValidationException($"Ilość może mieć najwyżej {MaxDecimalPlaces} miejsca po przecinku.");
        if (quantity != decimal.Truncate(quantity) && !allowsFraction)
            throw new CommandValidationException("Ilość musi być liczbą całkowitą dla tej jednostki miary.");
    }
}
