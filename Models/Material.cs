using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Material
{
    public int MaterialId { get; set; }

    public string MaterialName { get; set; } = null!;

    public string Unit { get; set; } = null!;

    public decimal DefaultBuyRate { get; set; }

    public decimal DefaultSellRate { get; set; }

    public decimal? CurrentStock { get; set; }

    public DateTime? UpdatedAt { get; set; }

    public virtual ICollection<Transactionitem> Transactionitems { get; set; } = new List<Transactionitem>();
}
