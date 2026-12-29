using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Companyprofile
{
    public int CompanyId { get; set; }

    public string CompanyName { get; set; } = null!;

    public string? GstNumber { get; set; }

    public string Phone { get; set; } = null!;

    public string Address { get; set; } = null!;

    public string? FooterNote { get; set; }

    public virtual ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
