namespace MagazineAPIApplication.Modules.Authentication;

public sealed record AuthenticationResult(string Token, Guid? UserId = null);
