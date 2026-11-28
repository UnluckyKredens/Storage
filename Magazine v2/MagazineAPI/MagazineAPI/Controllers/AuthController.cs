using System.Security.Claims;
using MagazineAPI.Contracts.Authentication;
using MagazineAPIApplication.Common.Exceptions;
using MagazineAPIApplication.Modules.Authentication;
using MagazineAPIApplication.Modules.Permissions;
using MagazineAPIApplication.Modules.Users;
using Mediator;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace MagazineAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(ISender sender) : ControllerBase
{
    [AllowAnonymous]
    [HttpPost("login")]
    [EnableRateLimiting("login")]
    public async Task<ActionResult<AuthResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await sender.Send(
                new LoginUserCommand(request.Login, request.Password),
                cancellationToken);

            return Ok(new AuthResponse(result.Token));
        }
        catch (UnauthorizedAccessException exception)
        {
            return Unauthorized(new { message = exception.Message });
        }
        catch (ResourceNotFoundException exception)
        {
            return Problem(
                statusCode: StatusCodes.Status500InternalServerError,
                title: exception.Message);
        }
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserView>> Me(CancellationToken cancellationToken)
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(idClaim, out var userId))
            return Unauthorized(new { message = "Token nie zawiera identyfikatora użytkownika." });

        return Ok(await sender.Send(new GetUserQuery(userId), cancellationToken));
    }

    [Authorize]
    [HttpPut("me")]
    public async Task<ActionResult<UpdatedAccountResult>> UpdateMe(
        [FromBody] UpdateOwnAccountRequest request,
        CancellationToken cancellationToken)
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(idClaim, out var userId))
            return Unauthorized(new { message = "Token nie zawiera identyfikatora użytkownika." });

        var result = await sender.Send(new UpdateOwnAccountCommand(
            userId, request.Login, request.FirstName, request.LastName,
            request.Email, request.CurrentPassword, request.NewPassword), cancellationToken);
        return Ok(result);
    }

    [Authorize]
    [HttpGet("me/permissions")]
    public async Task<ActionResult<PermissionsResponse>> MyPermissions(
        CancellationToken cancellationToken)
    {
        var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(idClaim, out var userId))
        {
            return Unauthorized(new { message = "Token nie zawiera identyfikatora użytkownika." });
        }

        var permissions = await sender.Send(
            new GetUserPermissionsQuery(userId),
            cancellationToken);

        var catalog = await sender.Send(new GetPermissionCatalogQuery(), cancellationToken);
        var names = permissions
            .Select(code => new PermissionNameResponse(
                code,
                catalog.FirstOrDefault(item => item.Code == code)?.Name ?? code))
            .ToArray();

        return Ok(new PermissionsResponse(permissions, names));
    }
}
