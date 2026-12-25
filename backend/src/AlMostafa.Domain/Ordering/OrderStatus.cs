using AlMostafa.Domain.Common;

namespace AlMostafa.Domain.Ordering;

/// <summary>
/// Full order lifecycle managed by the shop admin.
/// Legacy JSON value "demo-pending" is imported as <see cref="Pending"/>.
/// </summary>
public enum OrderStatus
{
    Pending = 0,
    Confirmed = 1,
    Preparing = 2,
    OutForDelivery = 3,
    Delivered = 4,
    Cancelled = 5,
}

public sealed record OrderStatusInfo(OrderStatus Status, string Code, LocalizedText Label);

/// <summary>Canonical wire codes and bilingual labels for <see cref="OrderStatus"/>.</summary>
public static class OrderStatuses
{
    public static readonly IReadOnlyList<OrderStatusInfo> All =
    [
        new(OrderStatus.Pending, "pending", new LocalizedText("قيد الانتظار", "Pending")),
        new(OrderStatus.Confirmed, "confirmed", new LocalizedText("تم التأكيد", "Confirmed")),
        new(OrderStatus.Preparing, "preparing", new LocalizedText("جاري التجهيز", "Preparing")),
        new(OrderStatus.OutForDelivery, "out_for_delivery", new LocalizedText("خرج للتوصيل", "Out for delivery")),
        new(OrderStatus.Delivered, "delivered", new LocalizedText("تم التوصيل", "Delivered")),
        new(OrderStatus.Cancelled, "cancelled", new LocalizedText("ملغي", "Cancelled")),
    ];

    public static OrderStatusInfo Info(OrderStatus status) =>
        All.FirstOrDefault(x => x.Status == status) ?? All[0];

    public static string CodeOf(OrderStatus status) => Info(status).Code;

    public static LocalizedText LabelOf(OrderStatus status) => Info(status).Label;

    public static bool TryParse(string? value, out OrderStatus status)
    {
        var normalized = (value ?? string.Empty).Trim();
        foreach (var item in All)
        {
            if (string.Equals(normalized, item.Code, StringComparison.OrdinalIgnoreCase)
                || string.Equals(normalized, item.Status.ToString(), StringComparison.OrdinalIgnoreCase))
            {
                status = item.Status;
                return true;
            }
        }
        status = default;
        return false;
    }

    public static OrderStatus Parse(string? value) =>
        TryParse(value, out var status)
            ? status
            : throw new DomainException(
                "invalid_order_status",
                $"Status must be one of: {string.Join(", ", All.Select(x => x.Code))}.");
}
