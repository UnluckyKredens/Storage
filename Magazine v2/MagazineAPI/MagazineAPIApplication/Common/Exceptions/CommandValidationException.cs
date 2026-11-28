namespace MagazineAPIApplication.Common.Exceptions;

public class CommandValidationException(string message) : Exception(message);
