using System.Text;
using MagazineAPIApplication.Common.Security;

namespace MagazineAPI.Startup;

public static class ConfigurationValidator
{
    public static void Validate(IConfiguration configuration, IHostEnvironment environment)
    {
        var jwt = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>();
        if (jwt is null)
            throw new InvalidOperationException("Brak konfiguracji sekcji JWT.");
        if (Encoding.UTF8.GetByteCount(jwt.SecretKey) < 32)
            throw new InvalidOperationException("Sekret JWT musi mieć co najmniej 32 bajty.");
        if (!environment.IsDevelopment() && jwt.SecretKey.Contains("Development", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Poza środowiskiem Development podaj własny sekret JWT.");
        if (string.IsNullOrWhiteSpace(jwt.Issuer))
            throw new InvalidOperationException("Podaj wydawcę tokenu JWT (Issuer).");
        if (string.IsNullOrWhiteSpace(jwt.Audience))
            throw new InvalidOperationException("Podaj odbiorcę tokenu JWT (Audience).");
        if (jwt.ExpirationMinutes < 1 || jwt.ExpirationMinutes > 1440)
            throw new InvalidOperationException("Czas ważności tokenu JWT musi mieć od 1 do 1440 minut.");

        foreach (var name in new[] { "DefaultConnection", "HistoryConnection" })
        {
            if (string.IsNullOrWhiteSpace(configuration.GetConnectionString(name)))
                throw new InvalidOperationException($"Brak ConnectionStrings:{name}. Skonfiguruj połączenia zgodnie z README.md.");
        }
    }
}
