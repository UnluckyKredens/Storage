namespace MagazineAPIApplication.Common.Exceptions;

public class ForbiddenOperationException(string message) : Exception(message);
