using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Party
{
    public int PartyId { get; set; }

    public string PartyName { get; set; } = null!;

    public string PartyType { get; set; } = null!;

    public string? Phone { get; set; }

    public string? GstNumber { get; set; }

    public string? Address { get; set; }

    public DateTime? CreatedAt { get; set; }

    public virtual ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
