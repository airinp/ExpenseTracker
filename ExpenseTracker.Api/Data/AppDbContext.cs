using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Transaction> Transactions { get; set; }
    public DbSet<Category> Categories { get; set; }
    public DbSet<TransactionType> TransactionTypes { get; set; }
    public DbSet<BankAccount> BankAccounts { get; set; }
    public DbSet<User> Users { get; set; }
    public DbSet<TransactionPlan> TransactionPlans { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Configure Transaction Amount with precision and scale
        modelBuilder.Entity<Transaction>()
            .Property(t => t.Amount)
            .HasPrecision(18, 2);

        // Configure BankAccount Balance with precision and scale
        modelBuilder.Entity<BankAccount>()
            .Property(b => b.Balance)
            .HasPrecision(18, 2);

        // Configure Transaction → BankAccount relationship
        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.BankAccount)
            .WithMany(b => b.Transactions)
            .HasForeignKey(t => t.BankAccountId)
            .OnDelete(DeleteBehavior.SetNull);

        // Configure Transfer account links (no inverse collection, SetNull on delete)
        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.AccountFrom)
            .WithMany()
            .HasForeignKey(t => t.AccountFromId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.NoAction);

        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.AccountTo)
            .WithMany()
            .HasForeignKey(t => t.AccountToId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.NoAction);

        // Configure Transaction relationships
        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.Category)
            .WithMany(c => c.Transactions)
            .HasForeignKey(t => t.CategoryId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Transaction>()
            .HasOne(t => t.TransactionType)
            .WithMany(tt => tt.Transactions)
            .HasForeignKey(t => t.TransactionTypeId)
            .OnDelete(DeleteBehavior.Cascade);

        // Configure indexes
        modelBuilder.Entity<Transaction>()
            .HasIndex(t => t.TransactionDate);

        // Category name is no longer globally unique — users can have custom categories with the same name as system ones
        modelBuilder.Entity<TransactionType>()
            .HasIndex(tt => tt.Name)
            .IsUnique();

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Username)
            .IsUnique();

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        // Configure TransactionPlan
        modelBuilder.Entity<TransactionPlan>()
            .Property(p => p.Amount)
            .HasPrecision(18, 2);

        modelBuilder.Entity<TransactionPlan>()
            .HasOne(p => p.Category)
            .WithMany()
            .HasForeignKey(p => p.CategoryId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
