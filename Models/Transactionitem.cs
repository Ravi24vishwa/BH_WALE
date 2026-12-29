using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Transactionitem
{
    public int ItemId { get; set; }

    public int TransactionId { get; set; }

    public int MaterialId { get; set; }

    public decimal Quantity { get; set; }

    public decimal AppliedRate { get; set; }

    public decimal LineTotal { get; set; }

    public virtual Material Material { get; set; } = null!;

    public virtual Transaction Transaction { get; set; } = null!;
}
