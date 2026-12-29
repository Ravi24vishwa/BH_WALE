using System.ComponentModel.DataAnnotations;

namespace Bhangerwale.Models;

public sealed record CompanySummaryDto(
    string CompanyName,
    string? GstNumber,
    string Phone,
    string Address,
    string? FooterNote = null);

public sealed record ReceiptLineItemDto(
    int ItemId,
    string MaterialName,
    string Unit,
    decimal Quantity,
    decimal AppliedRate,
    decimal LineTotal);

public sealed record TransactionReceiptDto(
    int TransactionId,
    string ReceiptNumber,
    string TransactionType,
    string PaymentStatus,
    DateTime TransactionTimestamp,
    decimal SubtotalAmount,
    decimal TaxAmount,
    decimal TotalAmount,
    CompanySummaryDto? Company,
    string PartyName,
    string? PartyPhone,
    string? PartyGstNumber,
    string? PartyAddress,
    IReadOnlyList<ReceiptLineItemDto> Items);

public sealed record ManagerMetricsDto(
    decimal TotalPurchasesAmount,
    int PurchaseCount,
    decimal TotalSalesAmount,
    int SaleCount,
    int PendingOrPartialCount,
    int MaterialCount,
    int PartyCount);

public sealed record MaterialItemDto(
    int MaterialId,
    string MaterialName,
    string Unit,
    decimal DefaultBuyRate,
    decimal DefaultSellRate,
    decimal CurrentStock);

public sealed record TransactionSummaryDto(
    int TransactionId,
    string ReceiptNumber,
    string PartyDisplayName,
    string TransactionType,
    decimal SubtotalAmount,
    decimal TaxAmount,
    decimal TotalAmount,
    string PaymentStatus,
    DateTime TransactionTimestamp);

public sealed record PartySummaryDto(
    int PartyId,
    string PartyName,
    string PartyType,
    string? Phone,
    string? GstNumber,
    string? Address);

public sealed record AdminMetricsDto(
    decimal TotalExpenses,
    int ActiveEmployeeCount,
    int TotalEmployeeCount,
    decimal MonthlyBasePayroll,
    decimal NetCashFlow);

public sealed record EmployeeSummaryDto(
    int EmployeeId,
    string FullName,
    string? Role,
    string? Phone,
    decimal BaseSalary,
    bool IsActive,
    DateOnly JoinedDate);

public sealed record ExpenseSummaryDto(
    int ExpenseId,
    string Category,
    string? EmployeeName,
    decimal Amount,
    string? Description,
    DateTime ExpenseTimestamp);

public sealed record UserSummaryDto(
    int UserId,
    string FullName,
    string Email,
    string RoleName,
    bool IsActive,
    DateTime CreatedAt);

public sealed record RoleOptionDto(
    int RoleId,
    string RoleName,
    string? Description);

public sealed record AdminDashboardSectionDto(
    AdminMetricsDto Metrics,
    IReadOnlyList<EmployeeSummaryDto> Employees,
    IReadOnlyList<ExpenseSummaryDto> Expenses,
    IReadOnlyList<UserSummaryDto> Users,
    IReadOnlyList<RoleOptionDto> AvailableRoles);

public sealed record DashboardResponse(
    string ViewerRole,
    bool CanAccessAdminView,
    CompanySummaryDto? Company,
    ManagerMetricsDto ManagerMetrics,
    IReadOnlyList<MaterialItemDto> Materials,
    IReadOnlyList<TransactionSummaryDto> Transactions,
    IReadOnlyList<PartySummaryDto> Parties,
    AdminDashboardSectionDto? Admin);

public sealed class UpdateUserAccessRequest
{
    [Required]
    [StringLength(50)]
    public string RoleName { get; init; } = string.Empty;

    public bool IsActive { get; init; } = true;
}

public sealed class CreateTransactionItemRequest
{
    [Range(1, int.MaxValue)]
    public int MaterialId { get; init; }

    [Range(0.001, 1_000_000)]
    public decimal Quantity { get; init; }

    [Range(0, 10_000_000)]
    public decimal AppliedRate { get; init; }
}

public sealed class CreateTransactionRequest
{
    [Required]
    public string TransactionType { get; init; } = "PURCHASE";

    public int? PartyId { get; init; }

    [StringLength(100)]
    public string? WalkinCustomerName { get; init; }

    [Range(0, 100)]
    public decimal TaxPercent { get; init; }

    [Required]
    public string PaymentStatus { get; init; } = "PAID";

    [Required]
    [MinLength(1)]
    public List<CreateTransactionItemRequest> Items { get; init; } = new();
}
