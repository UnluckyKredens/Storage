using MagazineAPIApplication.Common.ReadModels;
using Mediator;

namespace MagazineAPIApplication.Modules.Products;

public record GetProductQuery(Guid Id) : IQuery<ProductReadModel>;
