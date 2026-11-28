using System.Reflection;
using MagazineAPIApplication.Common.Interfaces;
using MagazineAPIApplication.Modules.Authentication;
using MagazineAPIApplication.Modules.Categories;
using MagazineAPIApplication.Modules.Contractors;
using MagazineAPIApplication.Modules.Locations;
using MagazineAPIApplication.Modules.Permissions;
using MagazineAPIApplication.Modules.Products;
using MagazineAPIApplication.Modules.Roles;
using MagazineAPIApplication.Modules.UnitsOfMeasure;
using MagazineAPIApplication.Modules.Users;
using MagazineAPIApplication.Modules.Warehouses;
using Mediator;

namespace MagazineAPI.Services;

/// <summary>
/// Zapisuje wpis audytu dla komend administracyjnych (użytkownicy, role, uprawnienia, katalog, magazyny, logowanie).
/// Operacje magazynowe (stany, dokumenty, wysyłki, zamówienia) same zapisują bardziej szczegółowe wpisy.
/// W podsumowaniu nigdy nie trafiają hasła ani inne pola poza nazwą/kodem obiektu.
/// </summary>
public sealed class AuditBehavior<TMessage, TResponse>(IAuditLogWriter auditLogWriter)
    : IPipelineBehavior<TMessage, TResponse> where TMessage : IMessage
{
    private sealed record Rule(
        string Entity, string? FixedAction, string Description, string IdProperty = "Id", bool ActorIsEntity = false);

    // Klucze oparte na typach: zmiana nazwy komendy daje błąd kompilacji zamiast cichego wyłączenia audytu.
    private static readonly Dictionary<string, Rule> Rules = new()
    {
        [typeof(SaveProductCommand).Name] = new("Product", null, "produkt", "ProductId"),
        [typeof(DeleteProductCommand).Name] = new("Product", "Delete", "produkt"),
        [typeof(SaveWarehouseCommand).Name] = new("Warehouse", null, "magazyn"),
        [typeof(DeleteWarehouseCommand).Name] = new("Warehouse", "Delete", "magazyn"),
        [typeof(SaveLocationCommand).Name] = new("Location", null, "lokalizację"),
        [typeof(DeleteLocationCommand).Name] = new("Location", "Delete", "lokalizację"),
        [typeof(SaveCategoryCommand).Name] = new("Category", null, "kategorię"),
        [typeof(DeleteCategoryCommand).Name] = new("Category", "Delete", "kategorię"),
        [typeof(SaveUnitOfMeasureCommand).Name] = new("UnitOfMeasure", null, "jednostkę miary"),
        [typeof(DeleteUnitOfMeasureCommand).Name] = new("UnitOfMeasure", "Delete", "jednostkę miary"),
        [typeof(SaveContractorCommand).Name] = new("Contractor", null, "kontrahenta"),
        [typeof(DeleteContractorCommand).Name] = new("Contractor", "Delete", "kontrahenta"),
        [typeof(CreateUserCommand).Name] = new("User", "Create", "użytkownika"),
        [typeof(UpdateUserCommand).Name] = new("User", "Update", "użytkownika", "UserId"),
        [typeof(DeleteUserCommand).Name] = new("User", "Delete", "użytkownika", "UserId"),
        [typeof(UpdateOwnAccountCommand).Name] = new("User", "Update", "własne konto", "UserId", ActorIsEntity: true),
        [typeof(SaveRoleCommand).Name] = new("Role", null, "rolę"),
        [typeof(DeleteRoleCommand).Name] = new("Role", "Delete", "rolę"),
        [typeof(UpdateRolePermissionsCommand).Name] = new("Role", "UpdatePermissions", "uprawnienia roli", "RoleId"),
        [typeof(SavePermissionCommand).Name] = new("Permission", null, "uprawnienie"),
        [typeof(DeletePermissionCommand).Name] = new("Permission", "Delete", "uprawnienie"),
        [typeof(LoginUserCommand).Name] = new("Auth", "Login", "logowanie", ActorIsEntity: true)
    };

    /// <summary>Nazwy komend objętych audytem (do testu, że każda reguła wskazuje istniejącą komendę).</summary>
    public static IReadOnlyCollection<string> AuditedCommandNames => Rules.Keys;

    private static readonly string[] ResponseIdProperties = ["Id", "ProductId", "UserId"];
    private static readonly string[] LabelProperties = ["Name", "Login", "Code", "LocationCode", "Symbol", "Sku"];

    public async ValueTask<TResponse> Handle(
        TMessage message, MessageHandlerDelegate<TMessage, TResponse> next, CancellationToken cancellationToken)
    {
        var response = await next(message, cancellationToken);
        if (!Rules.TryGetValue(message.GetType().Name, out var rule)) return response;

        var commandId = ReadId(message, rule.IdProperty);
        var action = rule.FixedAction ?? (commandId is null ? "Create" : "Update");
        var entityId = commandId ?? ReadId(response);
        var label = ReadLabel(message);
        var summary = rule.Entity == "Auth"
            ? $"Zalogowano użytkownika {label}."
            : $"{ActionVerb(action)} {rule.Description}{(label is null ? string.Empty : $" „{label}”")}.";

        // Przy logowaniu nikt nie jest jeszcze uwierzytelniony, więc sprawcą jest użytkownik, którego dotyczy wpis.
        var actorId = rule.ActorIsEntity ? entityId : null;
        await auditLogWriter.RecordAsync(
            new AuditLogRecord(action, rule.Entity, entityId?.ToString(), summary, UserId: actorId), cancellationToken);
        return response;
    }

    private static string ActionVerb(string action) => action switch
    {
        "Create" => "Utworzono",
        "Delete" => "Usunięto",
        "UpdatePermissions" => "Zmieniono",
        _ => "Zaktualizowano"
    };

    private static Guid? ReadId(object? source, string? property = null)
    {
        if (source is Guid direct) return direct == Guid.Empty ? null : direct;
        if (source is null) return null;
        foreach (var name in property is null ? ResponseIdProperties : [property])
        {
            var value = source.GetType().GetProperty(name, BindingFlags.Instance | BindingFlags.Public)?.GetValue(source);
            if (value is Guid id && id != Guid.Empty) return id;
        }
        return null;
    }

    private static string? ReadLabel(object source)
    {
        foreach (var name in LabelProperties)
        {
            var value = source.GetType().GetProperty(name, BindingFlags.Instance | BindingFlags.Public)?.GetValue(source) as string;
            if (!string.IsNullOrWhiteSpace(value)) return value.Trim();
        }
        return null;
    }
}
