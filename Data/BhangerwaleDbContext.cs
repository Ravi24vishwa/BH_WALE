using System;
using System.Collections.Generic;
using Bhangerwale.Models;
using Microsoft.EntityFrameworkCore;

namespace Bhangerwale.Data;

public partial class BhangerwaleDbContext : DbContext
{
    public BhangerwaleDbContext()
    {
    }

    public BhangerwaleDbContext(DbContextOptions<BhangerwaleDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Companyprofile> Companyprofiles { get; set; }

    public virtual DbSet<Employee> Employees { get; set; }

    public virtual DbSet<Expense> Expenses { get; set; }

    public virtual DbSet<Material> Materials { get; set; }

    public virtual DbSet<Party> Parties { get; set; }

    public virtual DbSet<Role> Roles { get; set; }

    public virtual DbSet<Transaction> Transactions { get; set; }

    public virtual DbSet<Transactionitem> Transactionitems { get; set; }

    public virtual DbSet<User> Users { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        => optionsBuilder.UseNpgsql("Name=ConnectionStrings:DefaultConnection");

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Companyprofile>(entity =>
        {
            entity.HasKey(e => e.CompanyId).HasName("companyprofile_pkey");

            entity.ToTable("companyprofile");

            entity.Property(e => e.CompanyId).HasColumnName("company_id");
            entity.Property(e => e.Address).HasColumnName("address");
            entity.Property(e => e.CompanyName)
                .HasMaxLength(150)
                .HasColumnName("company_name");
            entity.Property(e => e.FooterNote)
                .HasMaxLength(255)
                .HasDefaultValueSql("'Thank you for your business!'::character varying")
                .HasColumnName("footer_note");
            entity.Property(e => e.GstNumber)
                .HasMaxLength(20)
                .HasColumnName("gst_number");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .HasColumnName("phone");
        });

        modelBuilder.Entity<Employee>(entity =>
        {
            entity.HasKey(e => e.EmployeeId).HasName("employees_pkey");

            entity.ToTable("employees");

            entity.Property(e => e.EmployeeId).HasColumnName("employee_id");
            entity.Property(e => e.BaseSalary)
                .HasPrecision(10, 2)
                .HasColumnName("base_salary");
            entity.Property(e => e.FullName)
                .HasMaxLength(100)
                .HasColumnName("full_name");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.JoinedDate).HasColumnName("joined_date");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .HasColumnName("phone");
            entity.Property(e => e.Role)
                .HasMaxLength(50)
                .HasColumnName("role");
        });

        modelBuilder.Entity<Expense>(entity =>
        {
            entity.HasKey(e => e.ExpenseId).HasName("expenses_pkey");

            entity.ToTable("expenses");

            entity.Property(e => e.ExpenseId).HasColumnName("expense_id");
            entity.Property(e => e.Amount)
                .HasPrecision(10, 2)
                .HasColumnName("amount");
            entity.Property(e => e.Category)
                .HasMaxLength(30)
                .HasColumnName("category");
            entity.Property(e => e.Description)
                .HasMaxLength(255)
                .HasColumnName("description");
            entity.Property(e => e.EmployeeId).HasColumnName("employee_id");
            entity.Property(e => e.ExpenseTimestamp)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("expense_timestamp");

            entity.HasOne(d => d.Employee).WithMany(p => p.Expenses)
                .HasForeignKey(d => d.EmployeeId)
                .HasConstraintName("expenses_employee_id_fkey");
        });

        modelBuilder.Entity<Material>(entity =>
        {
            entity.HasKey(e => e.MaterialId).HasName("materials_pkey");

            entity.ToTable("materials");

            entity.HasIndex(e => e.MaterialName, "materials_material_name_key").IsUnique();

            entity.Property(e => e.MaterialId).HasColumnName("material_id");
            entity.Property(e => e.CurrentStock)
                .HasPrecision(12, 3)
                .HasDefaultValueSql("0.000")
                .HasColumnName("current_stock");
            entity.Property(e => e.DefaultBuyRate)
                .HasPrecision(10, 2)
                .HasColumnName("default_buy_rate");
            entity.Property(e => e.DefaultSellRate)
                .HasPrecision(10, 2)
                .HasColumnName("default_sell_rate");
            entity.Property(e => e.MaterialName)
                .HasMaxLength(100)
                .HasColumnName("material_name");
            entity.Property(e => e.Unit)
                .HasMaxLength(20)
                .HasDefaultValueSql("'KG'::character varying")
                .HasColumnName("unit");
            entity.Property(e => e.UpdatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("updated_at");
        });

        modelBuilder.Entity<Party>(entity =>
        {
            entity.HasKey(e => e.PartyId).HasName("parties_pkey");

            entity.ToTable("parties");

            entity.Property(e => e.PartyId).HasColumnName("party_id");
            entity.Property(e => e.Address).HasColumnName("address");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("created_at");
            entity.Property(e => e.GstNumber)
                .HasMaxLength(20)
                .HasColumnName("gst_number");
            entity.Property(e => e.PartyName)
                .HasMaxLength(150)
                .HasColumnName("party_name");
            entity.Property(e => e.PartyType)
                .HasMaxLength(20)
                .HasColumnName("party_type");
            entity.Property(e => e.Phone)
                .HasMaxLength(20)
                .HasColumnName("phone");
        });

        modelBuilder.Entity<Role>(entity =>
        {
            entity.ToTable("roles");

            entity.HasIndex(e => e.RoleName, "IX_roles_role_name").IsUnique();

            entity.Property(e => e.RoleId).HasColumnName("role_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnName("created_at");
            entity.Property(e => e.Description)
                .HasMaxLength(255)
                .HasColumnName("description");
            entity.Property(e => e.RoleName)
                .HasMaxLength(50)
                .HasColumnName("role_name");
        });

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.HasKey(e => e.TransactionId).HasName("transactions_pkey");

            entity.ToTable("transactions");

            entity.HasIndex(e => e.ReceiptNumber, "transactions_receipt_number_key").IsUnique();

            entity.Property(e => e.TransactionId).HasColumnName("transaction_id");
            entity.Property(e => e.CompanyId).HasColumnName("company_id");
            entity.Property(e => e.PartyId).HasColumnName("party_id");
            entity.Property(e => e.PaymentStatus)
                .HasMaxLength(20)
                .HasDefaultValueSql("'PAID'::character varying")
                .HasColumnName("payment_status");
            entity.Property(e => e.ReceiptNumber)
                .HasMaxLength(30)
                .HasColumnName("receipt_number");
            entity.Property(e => e.SubtotalAmount)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0.00")
                .HasColumnName("subtotal_amount");
            entity.Property(e => e.TaxAmount)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0.00")
                .HasColumnName("tax_amount");
            entity.Property(e => e.TotalAmount)
                .HasPrecision(12, 2)
                .HasDefaultValueSql("0.00")
                .HasColumnName("total_amount");
            entity.Property(e => e.TransactionTimestamp)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("timestamp without time zone")
                .HasColumnName("transaction_timestamp");
            entity.Property(e => e.TransactionType)
                .HasMaxLength(15)
                .HasColumnName("transaction_type");
            entity.Property(e => e.WalkinCustomerName)
                .HasMaxLength(100)
                .HasColumnName("walkin_customer_name");

            entity.HasOne(d => d.Company).WithMany(p => p.Transactions)
                .HasForeignKey(d => d.CompanyId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("transactions_company_id_fkey");

            entity.HasOne(d => d.Party).WithMany(p => p.Transactions)
                .HasForeignKey(d => d.PartyId)
                .HasConstraintName("transactions_party_id_fkey");
        });

        modelBuilder.Entity<Transactionitem>(entity =>
        {
            entity.HasKey(e => e.ItemId).HasName("transactionitems_pkey");

            entity.ToTable("transactionitems");

            entity.Property(e => e.ItemId).HasColumnName("item_id");
            entity.Property(e => e.AppliedRate)
                .HasPrecision(10, 2)
                .HasColumnName("applied_rate");
            entity.Property(e => e.LineTotal)
                .HasPrecision(12, 2)
                .HasColumnName("line_total");
            entity.Property(e => e.MaterialId).HasColumnName("material_id");
            entity.Property(e => e.Quantity)
                .HasPrecision(10, 3)
                .HasColumnName("quantity");
            entity.Property(e => e.TransactionId).HasColumnName("transaction_id");

            entity.HasOne(d => d.Material).WithMany(p => p.Transactionitems)
                .HasForeignKey(d => d.MaterialId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("transactionitems_material_id_fkey");

            entity.HasOne(d => d.Transaction).WithMany(p => p.Transactionitems)
                .HasForeignKey(d => d.TransactionId)
                .HasConstraintName("transactionitems_transaction_id_fkey");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");

            entity.HasIndex(e => e.Email, "IX_users_email").IsUnique();

            entity.HasIndex(e => e.RoleId, "IX_users_role_id");

            entity.Property(e => e.UserId).HasColumnName("user_id");
            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnName("created_at");
            entity.Property(e => e.Email)
                .HasMaxLength(150)
                .HasColumnName("email");
            entity.Property(e => e.FullName)
                .HasMaxLength(100)
                .HasColumnName("full_name");
            entity.Property(e => e.IsActive)
                .HasDefaultValue(true)
                .HasColumnName("is_active");
            entity.Property(e => e.PasswordHash)
                .HasMaxLength(255)
                .HasColumnName("password_hash");
            entity.Property(e => e.RoleId).HasColumnName("role_id");

            entity.HasOne(d => d.Role).WithMany(p => p.Users)
                .HasForeignKey(d => d.RoleId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
