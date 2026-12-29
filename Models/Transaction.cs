using System;
using System.Collections.Generic;

namespace Bhangerwale.Models;

public partial class Transaction
{
    public int TransactionId { get; set; }

    public string ReceiptNumber { get; set; } = null!;

    public int CompanyId { get; set; }

    public int? PartyId { get; set; }

    public string? WalkinCustomerName { get; set; }

    public string TransactionType { get; set; } = null!;

    public decimal SubtotalAmount { get; set; }

    public decimal TaxAmount { get; set; }

    public decimal TotalAmount { get; set; }

    public string? PaymentStatus { get; set; }

    public DateTime TransactionTimestamp { get; set; }

    public virtual Companyprofile Company { get; set; } = null!;

    public virtual Party? Party { get; set; }

    public virtual ICollection<Transactionitem> Transactionitems { get; set; } = new List<Transactionitem>();
}
