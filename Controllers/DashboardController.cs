using Bhangerwale.Data;
using Bhangerwale.Models;
using Bhangerwale.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Bhangerwale.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DashboardController : ControllerBase
{
    private readonly BhangerwaleDbContext _db;
    private readonly ITokenService _tokenService;

    public DashboardController(BhangerwaleDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(DashboardResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetDashboard(CancellationToken cancellationToken)
    {
        var authResult = await AuthenticateCallerAsync(cancellationToken);
        if (authResult.ErrorResult is not null)
        {
            return authResult.ErrorResult;
        }

        var caller = authResult.User!;
        var callerRole = caller.Role.RoleName;
        var isAdmin = IsAdminRole(callerRole);

        var company = await _db.Companyprofiles
            .AsNoTracking()
            .Select(c => new CompanySummaryDto(c.CompanyName, c.GstNumber, c.Phone, c.Address, c.FooterNote))
            .FirstOrDefaultAsync(cancellationToken);

        var materials = await _db.Materials
            .AsNoTracking()
            .OrderBy(m => m.MaterialName)
            .Select(m => new MaterialItemDto(
                m.MaterialId,
                m.MaterialName,
                m.Unit,
                m.DefaultBuyRate,
                m.DefaultSellRate,
                m.CurrentStock ?? 0m))
            .ToListAsync(cancellationToken);

        var transactions = await _db.Transactions
            .AsNoTracking()
            .Include(t => t.Party)
            .OrderByDescending(t => t.TransactionTimestamp)
            .Select(t => new TransactionSummaryDto(
                t.TransactionId,
                t.ReceiptNumber,
                t.Party != null ? t.Party.PartyName : (t.WalkinCustomerName ?? "Walk-in Customer"),
                t.TransactionType,
                t.SubtotalAmount,
                t.TaxAmount,
                t.TotalAmount,
                t.PaymentStatus ?? "PAID",
                t.TransactionTimestamp))
            .ToListAsync(cancellationToken);

        var parties = await _db.Parties
            .AsNoTracking()
            .OrderBy(p => p.PartyName)
            .Select(p => new PartySummaryDto(
                p.PartyId,
                p.PartyName,
                p.PartyType,
                p.Phone,
                p.GstNumber,
                p.Address))
            .ToListAsync(cancellationToken);

        var purchases = transactions.Where(t => t.TransactionType == "PURCHASE").ToList();
        var sales = transactions.Where(t => t.TransactionType == "SALE").ToList();
        var pendingOrPartial = transactions.Count(t => t.PaymentStatus != "PAID");

        var managerMetrics = new ManagerMetricsDto(
            TotalPurchasesAmount: purchases.Sum(t => t.TotalAmount),
            PurchaseCount: purchases.Count,
            TotalSalesAmount: sales.Sum(t => t.TotalAmount),
            SaleCount: sales.Count,
            PendingOrPartialCount: pendingOrPartial,
            MaterialCount: materials.Count,
            PartyCount: parties.Count);

        AdminDashboardSectionDto? adminSection = null;
        if (isAdmin)
        {
            var employees = await _db.Employees
                .AsNoTracking()
                .OrderByDescending(e => e.IsActive ?? true)
                .ThenBy(e => e.FullName)
                .Select(e => new EmployeeSummaryDto(
                    e.EmployeeId,
                    e.FullName,
                    e.Role,
                    e.Phone,
                    e.BaseSalary,
                    e.IsActive ?? true,
                    e.JoinedDate))
                .ToListAsync(cancellationToken);

            var expenses = await _db.Expenses
                .AsNoTracking()
                .Include(e => e.Employee)
                .OrderByDescending(e => e.ExpenseTimestamp)
                .Select(e => new ExpenseSummaryDto(
                    e.ExpenseId,
                    e.Category,
                    e.Employee != null ? e.Employee.FullName : null,
                    e.Amount,
                    e.Description,
                    e.ExpenseTimestamp))
                .ToListAsync(cancellationToken);

            var users = await _db.Users
                .AsNoTracking()
                .Include(u => u.Role)
                .OrderBy(u => u.UserId)
                .Select(u => new UserSummaryDto(
                    u.UserId,
                    u.FullName,
                    u.Email,
                    u.Role.RoleName,
                    u.IsActive,
                    u.CreatedAt))
                .ToListAsync(cancellationToken);

            var roles = await _db.Roles
                .AsNoTracking()
                .OrderBy(r => r.RoleId)
                .Select(r => new RoleOptionDto(r.RoleId, r.RoleName, r.Description))
                .ToListAsync(cancellationToken);

            var totalExpenses = expenses.Sum(e => e.Amount);
            var activeEmployees = employees.Where(e => e.IsActive).ToList();
            var monthlyPayroll = activeEmployees.Sum(e => e.BaseSalary);
            var netCashFlow = managerMetrics.TotalSalesAmount - managerMetrics.TotalPurchasesAmount - totalExpenses;

            adminSection = new AdminDashboardSectionDto(
                new AdminMetricsDto(
                    totalExpenses,
                    activeEmployees.Count,
                    employees.Count,
                    monthlyPayroll,
                    netCashFlow),
                employees,
                expenses,
                users,
                roles);
        }

        return Ok(new DashboardResponse(
            callerRole,
            isAdmin,
            company,
            managerMetrics,
            materials,
            transactions,
            parties,
            adminSection));
    }

    [HttpGet("transactions/{transactionId:int}")]
    [ProducesResponseType(typeof(TransactionReceiptDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTransactionReceipt(
        int transactionId,
        CancellationToken cancellationToken)
    {
        var authResult = await AuthenticateCallerAsync(cancellationToken);
        if (authResult.ErrorResult is not null)
        {
            return authResult.ErrorResult;
        }

        var tx = await _db.Transactions
            .AsNoTracking()
            .Include(t => t.Company)
            .Include(t => t.Party)
            .Include(t => t.Transactionitems)
                .ThenInclude(i => i.Material)
            .FirstOrDefaultAsync(t => t.TransactionId == transactionId, cancellationToken);

        if (tx is null)
        {
            return NotFound(new { message = "Transaction receipt not found." });
        }

        var company = new CompanySummaryDto(
            tx.Company.CompanyName,
            tx.Company.GstNumber,
            tx.Company.Phone,
            tx.Company.Address,
            tx.Company.FooterNote);

        var items = tx.Transactionitems
            .OrderBy(i => i.ItemId)
            .Select(i => new ReceiptLineItemDto(
                i.ItemId,
                i.Material.MaterialName,
                i.Material.Unit,
                i.Quantity,
                i.AppliedRate,
                i.LineTotal))
            .ToList();

        return Ok(new TransactionReceiptDto(
            tx.TransactionId,
            tx.ReceiptNumber,
            tx.TransactionType,
            tx.PaymentStatus ?? "PAID",
            tx.TransactionTimestamp,
            tx.SubtotalAmount,
            tx.TaxAmount,
            tx.TotalAmount,
            company,
            tx.Party?.PartyName ?? tx.WalkinCustomerName ?? "Walk-in Customer",
            tx.Party?.Phone,
            tx.Party?.GstNumber,
            tx.Party?.Address,
            items));
    }

    [HttpPost("transactions")]
    [ProducesResponseType(typeof(TransactionSummaryDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CreateTransaction(
        [FromBody] CreateTransactionRequest request,
        CancellationToken cancellationToken)
    {
        var authResult = await AuthenticateCallerAsync(cancellationToken);
        if (authResult.ErrorResult is not null)
        {
            return authResult.ErrorResult;
        }

        var txType = request.TransactionType.Trim().ToUpperInvariant();
        if (txType != "PURCHASE" && txType != "SALE")
        {
            return BadRequest(new { message = "TransactionType must be PURCHASE or SALE." });
        }

        var paymentStatus = request.PaymentStatus.Trim().ToUpperInvariant();
        if (paymentStatus != "PAID" && paymentStatus != "PARTIAL" && paymentStatus != "PENDING")
        {
            return BadRequest(new { message = "PaymentStatus must be PAID, PARTIAL, or PENDING." });
        }

        var walkinName = string.IsNullOrWhiteSpace(request.WalkinCustomerName)
            ? null
            : request.WalkinCustomerName.Trim();

        if (!request.PartyId.HasValue && walkinName is null)
        {
            return BadRequest(new { message = "Select a registered party or enter a walk-in customer name." });
        }

        var companyId = await _db.Companyprofiles
            .Select(c => c.CompanyId)
            .FirstOrDefaultAsync(cancellationToken);
        if (companyId == 0)
        {
            return BadRequest(new { message = "Company profile is not configured." });
        }

        string partyDisplayName;
        if (request.PartyId.HasValue)
        {
            var party = await _db.Parties
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.PartyId == request.PartyId.Value, cancellationToken);
            if (party is null)
            {
                return BadRequest(new { message = "Selected party was not found." });
            }
            partyDisplayName = party.PartyName;
            walkinName = null;
        }
        else
        {
            partyDisplayName = walkinName!;
        }

        var materialIds = request.Items.Select(i => i.MaterialId).Distinct().ToList();
        var materialsById = await _db.Materials
            .Where(m => materialIds.Contains(m.MaterialId))
            .ToDictionaryAsync(m => m.MaterialId, cancellationToken);

        if (materialsById.Count != materialIds.Count)
        {
            return BadRequest(new { message = "One or more selected materials do not exist." });
        }

        // Aggregate requested quantities per material to validate stock accurately across duplicate lines.
        if (txType == "SALE")
        {
            foreach (var group in request.Items.GroupBy(i => i.MaterialId))
            {
                var material = materialsById[group.Key];
                var requestedQty = group.Sum(i => i.Quantity);
                var available = material.CurrentStock ?? 0m;
                if (available < requestedQty)
                {
                    return BadRequest(new
                    {
                        message = $"Insufficient stock for {material.MaterialName} (available: {available:0.###} {material.Unit})."
                    });
                }
            }
        }

        var nowLocal = DateTime.SpecifyKind(DateTime.Now, DateTimeKind.Unspecified);

        await using var dbTransaction = await _db.Database.BeginTransactionAsync(cancellationToken);

        var nextSeq = (await _db.Transactions.MaxAsync(t => (int?)t.TransactionId, cancellationToken) ?? 0) + 1;
        var receiptNumber = $"RCP-{nowLocal.Year}-{nextSeq:D4}";
        while (await _db.Transactions.AnyAsync(t => t.ReceiptNumber == receiptNumber, cancellationToken))
        {
            nextSeq++;
            receiptNumber = $"RCP-{nowLocal.Year}-{nextSeq:D4}";
        }

        decimal subtotal = 0m;
        var lineItems = new List<Transactionitem>(request.Items.Count);
        foreach (var item in request.Items)
        {
            var lineTotal = Math.Round(item.Quantity * item.AppliedRate, 2, MidpointRounding.AwayFromZero);
            subtotal += lineTotal;

            lineItems.Add(new Transactionitem
            {
                MaterialId = item.MaterialId,
                Quantity = item.Quantity,
                AppliedRate = item.AppliedRate,
                LineTotal = lineTotal
            });

            var material = materialsById[item.MaterialId];
            var currentStock = material.CurrentStock ?? 0m;
            material.CurrentStock = txType == "PURCHASE"
                ? currentStock + item.Quantity
                : currentStock - item.Quantity;
            material.UpdatedAt = nowLocal;
        }

        var taxAmount = Math.Round(subtotal * (request.TaxPercent / 100m), 2, MidpointRounding.AwayFromZero);
        var totalAmount = subtotal + taxAmount;

        var transaction = new Transaction
        {
            ReceiptNumber = receiptNumber,
            CompanyId = companyId,
            PartyId = request.PartyId,
            WalkinCustomerName = walkinName,
            TransactionType = txType,
            SubtotalAmount = subtotal,
            TaxAmount = taxAmount,
            TotalAmount = totalAmount,
            PaymentStatus = paymentStatus,
            TransactionTimestamp = nowLocal,
            Transactionitems = lineItems
        };

        _db.Transactions.Add(transaction);
        await _db.SaveChangesAsync(cancellationToken);
        await dbTransaction.CommitAsync(cancellationToken);

        var dto = new TransactionSummaryDto(
            transaction.TransactionId,
            transaction.ReceiptNumber,
            partyDisplayName,
            transaction.TransactionType,
            transaction.SubtotalAmount,
            transaction.TaxAmount,
            transaction.TotalAmount,
            transaction.PaymentStatus ?? "PAID",
            transaction.TransactionTimestamp);

        return StatusCode(StatusCodes.Status201Created, dto);
    }

    [HttpPatch("users/{userId:int}/access")]
    [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateUserAccess(
        int userId,
        [FromBody] UpdateUserAccessRequest request,
        CancellationToken cancellationToken)
    {
        var authResult = await AuthenticateCallerAsync(cancellationToken);
        if (authResult.ErrorResult is not null)
        {
            return authResult.ErrorResult;
        }

        var caller = authResult.User!;
        var callerRole = caller.Role.RoleName;
        if (!IsAdminRole(callerRole))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Admin privileges are required." });
        }

        var targetUser = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.UserId == userId, cancellationToken);
        if (targetUser is null)
        {
            return NotFound(new { message = "User not found." });
        }

        var normalizedRole = request.RoleName.Trim().ToLowerInvariant();
        var targetRole = await _db.Roles
            .FirstOrDefaultAsync(r => r.RoleName == normalizedRole, cancellationToken);
        if (targetRole is null)
        {
            return BadRequest(new { message = $"Unknown role '{request.RoleName}'." });
        }

        var isCallerSuperAdmin = string.Equals(callerRole, "super_admin", StringComparison.OrdinalIgnoreCase);
        if (!isCallerSuperAdmin &&
            (string.Equals(targetUser.Role.RoleName, "super_admin", StringComparison.OrdinalIgnoreCase) ||
             string.Equals(targetRole.RoleName, "super_admin", StringComparison.OrdinalIgnoreCase)))
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Only a super_admin can assign or modify super_admin accounts." });
        }

        if (targetUser.UserId == caller.UserId && (!request.IsActive || targetRole.RoleName != callerRole))
        {
            return BadRequest(new { message = "You cannot deactivate or demote your own active admin account." });
        }

        targetUser.RoleId = targetRole.RoleId;
        targetUser.IsActive = request.IsActive;
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(new UserSummaryDto(
            targetUser.UserId,
            targetUser.FullName,
            targetUser.Email,
            targetRole.RoleName,
            targetUser.IsActive,
            targetUser.CreatedAt));
    }

    private async Task<(User? User, IActionResult? ErrorResult)> AuthenticateCallerAsync(CancellationToken cancellationToken)
    {
        var authHeader = Request.Headers.Authorization.ToString();
        if (!authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return (null, Unauthorized(new { message = "Authentication token is required." }));
        }

        var token = authHeader["Bearer ".Length..].Trim();
        var payload = _tokenService.ValidateToken(token);
        if (payload is null)
        {
            return (null, Unauthorized(new { message = "Session token is invalid or expired. Please sign in again." }));
        }

        var user = await _db.Users
            .Include(u => u.Role)
            .FirstOrDefaultAsync(u => u.UserId == payload.UserId, cancellationToken);

        if (user is null)
        {
            return (null, Unauthorized(new { message = "Account no longer exists." }));
        }

        if (!user.IsActive)
        {
            return (null, StatusCode(StatusCodes.Status403Forbidden, new { message = "This account is currently inactive." }));
        }

        return (user, null);
    }

    private static bool IsAdminRole(string roleName) =>
        string.Equals(roleName, "admin", StringComparison.OrdinalIgnoreCase) ||
        string.Equals(roleName, "super_admin", StringComparison.OrdinalIgnoreCase);
}
