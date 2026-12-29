using Bhangerwale.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace Bhangerwale.Data;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Role> Roles => Set<Role>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var seedTimestamp = new DateTime(2026, 12, 26, 0, 0, 0, DateTimeKind.Utc);

        modelBuilder.Entity<Role>(entity =>
        {
            entity.ToTable("roles");
            entity.HasKey(r => r.RoleId);

            entity.Property(r => r.RoleId)
                .HasColumnName("role_id");

            entity.Property(r => r.RoleName)
                .HasColumnName("role_name")
                .HasMaxLength(50)
                .IsRequired();

            entity.HasIndex(r => r.RoleName)
                .IsUnique();

            entity.Property(r => r.Description)
                .HasColumnName("description")
                .HasMaxLength(255);

            entity.Property(r => r.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamp with time zone")
                .HasDefaultValueSql("CURRENT_TIMESTAMP");

            entity.HasData(
                new Role
                {
                    RoleId = 1,
                    RoleName = "super_admin",
                    Description = "Full system access across all shops, settings, and users",
                    CreatedAt = seedTimestamp
                },
                new Role
                {
                    RoleId = 2,
                    RoleName = "admin",
                    Description = "Manage shop operations, rates, staff, and reports",
                    CreatedAt = seedTimestamp
                },
                new Role
                {
                    RoleId = 3,
                    RoleName = "manager",
                    Description = "Manage daily purchases, sales receipts, and inventory",
                    CreatedAt = seedTimestamp
                });
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users");
            entity.HasKey(u => u.UserId);

            entity.Property(u => u.UserId)
                .HasColumnName("user_id");

            entity.Property(u => u.FullName)
                .HasColumnName("full_name")
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(u => u.Email)
                .HasColumnName("email")
                .HasMaxLength(150)
                .IsRequired();

            entity.HasIndex(u => u.Email)
                .IsUnique();

            entity.Property(u => u.PasswordHash)
                .HasColumnName("password_hash")
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(u => u.RoleId)
                .HasColumnName("role_id")
                .IsRequired();

            entity.Property(u => u.IsActive)
                .HasColumnName("is_active")
                .HasDefaultValue(true)
                .IsRequired();

            entity.Property(u => u.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamp with time zone")
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .IsRequired();

            entity.HasOne(u => u.Role)
                .WithMany(r => r.Users)
                .HasForeignKey(u => u.RoleId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
