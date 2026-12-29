using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Expense
{
    public int ExpenseId { get; set; }

    public string Category { get; set; } = null!;

    public int? EmployeeId { get; set; }

    public decimal Amount { get; set; }

    public string? Description { get; set; }

    public DateTime ExpenseTimestamp { get; set; }

    public virtual Employee? Employee { get; set; }
}
