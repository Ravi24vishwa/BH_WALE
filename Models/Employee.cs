using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Employee
{
    public int EmployeeId { get; set; }

    public string FullName { get; set; } = null!;

    public string? Role { get; set; }

    public string? Phone { get; set; }

    public decimal BaseSalary { get; set; }

    public bool? IsActive { get; set; }

    public DateOnly JoinedDate { get; set; }

    public virtual ICollection<Expense> Expenses { get; set; } = new List<Expense>();
}
