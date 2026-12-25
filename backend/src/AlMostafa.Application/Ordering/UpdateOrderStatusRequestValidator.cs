using AlMostafa.Domain.Ordering;
using FluentValidation;

namespace AlMostafa.Application.Ordering;

public sealed class UpdateOrderStatusRequestValidator : AbstractValidator<UpdateOrderStatusRequest>
{
    public UpdateOrderStatusRequestValidator()
    {
        RuleFor(x => x.Status)
            .NotEmpty()
            .Must(s => OrderStatuses.TryParse(s, out _))
            .WithMessage($"Status must be one of: {string.Join(", ", OrderStatuses.All.Select(x => x.Code))}.");
    }
}
