namespace MagazineAPIApplication.Common.Security;

public record JwtTokenResult(string AccessToken, DateTime ExpiresAtUtc);
