namespace MagazineAPIApplication.Modules.Authentication;

public record AuthenticationResult(string Token, Guid? UserId = null);
