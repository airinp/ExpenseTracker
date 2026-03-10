using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories;

namespace ExpenseTracker.Tests.Repositories;

public class TransactionRepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _context;
    private readonly TransactionRepository _sut;

    public TransactionRepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new AppDbContext(options);
        _context.Database.EnsureCreated();
        _sut = new TransactionRepository(_context);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    /// <summary>Seeds a bank account and a transaction type, returns both.</summary>
    private async Task<(BankAccount account, TransactionType type)> SeedPrerequisitesAsync(
        int userId = 1, string typeName = "Expense")
    {
        var account = new BankAccount
        {
            Name = $"Account-{userId}-{Guid.NewGuid():N}",
            Type = "Checking",
            Currency = "USD",
            Balance = 1000m,
            UserId = userId
        };
        _context.BankAccounts.Add(account);

        var type = new TransactionType { Name = typeName, Description = "Type" };
        _context.TransactionTypes.Add(type);

        await _context.SaveChangesAsync();
        return (account, type);
    }

    private static Transaction MakeTransaction(
        int bankAccountId,
        int typeId,
        string description = "Coffee",
        decimal amount = -5m,
        DateTime? date = null) =>
        new()
        {
            Description = description,
            Amount = amount,
            TransactionDate = date ?? DateTime.UtcNow,
            BankAccountId = bankAccountId,
            TransactionTypeId = typeId
        };

    // ── GetAllAsync (override) ──────────────────────────────────────────────

    [Fact]
    public async Task GetAllAsync_ReturnsAllTransactions_WithNavigationProperties()
    {
        // Arrange
        var (account, type) = await SeedPrerequisitesAsync();
        await _sut.AddAsync(MakeTransaction(account.Id, type.Id));

        // Act
        var result = (await _sut.GetAllAsync()).ToList();

        // Assert
        result.Should().HaveCount(1);
        result[0].BankAccount.Should().NotBeNull();
        result[0].TransactionType.Should().NotBeNull();
    }

    [Fact]
    public async Task GetAllAsync_ReturnsTransactionsOrderedByDateDescending()
    {
        // Arrange
        var (account, type) = await SeedPrerequisitesAsync();
        var older = DateTime.UtcNow.AddDays(-5);
        var newer = DateTime.UtcNow;

        await _sut.AddAsync(MakeTransaction(account.Id, type.Id, "Old", date: older));
        await _sut.AddAsync(MakeTransaction(account.Id, type.Id, "New", date: newer));

        // Act
        var result = (await _sut.GetAllAsync()).ToList();

        // Assert
        result[0].Description.Should().Be("New");
        result[1].Description.Should().Be("Old");
    }

    [Fact]
    public async Task GetAllAsync_ReturnsEmpty_WhenNoTransactions()
    {
        // Act
        var result = await _sut.GetAllAsync();

        // Assert
        result.Should().BeEmpty();
    }

    // ── GetAllByUserAsync ───────────────────────────────────────────────────

    [Fact]
    public async Task GetAllByUserAsync_ReturnsOnlyTransactionsLinkedToUserAccounts()
    {
        // Arrange
        var (account1, type) = await SeedPrerequisitesAsync(userId: 1, typeName: "ExpType1");
        var account2 = new BankAccount { Name = "OtherUser", Type = "Checking", Currency = "USD", Balance = 500m, UserId = 2 };
        _context.BankAccounts.Add(account2);
        await _context.SaveChangesAsync();

        await _sut.AddAsync(MakeTransaction(account1.Id, type.Id, "UserTx"));
        await _sut.AddAsync(MakeTransaction(account2.Id, type.Id, "OtherTx"));

        // Act
        var result = await _sut.GetAllByUserAsync(userId: 1);

        // Assert
        result.Should().HaveCount(1);
        result.First().Description.Should().Be("UserTx");
    }

    [Fact]
    public async Task GetAllByUserAsync_ReturnsEmpty_WhenUserHasNoTransactions()
    {
        // Arrange — seed for user 1 only
        var (account, type) = await SeedPrerequisitesAsync(userId: 1, typeName: "ExpType2");
        await _sut.AddAsync(MakeTransaction(account.Id, type.Id));

        // Act
        var result = await _sut.GetAllByUserAsync(userId: 99);

        // Assert
        result.Should().BeEmpty();
    }

    [Fact]
    public async Task GetAllByUserAsync_IncludesNavigationProperties()
    {
        // Arrange
        var (account, type) = await SeedPrerequisitesAsync(userId: 1, typeName: "ExpType3");
        await _sut.AddAsync(MakeTransaction(account.Id, type.Id));

        // Act
        var result = (await _sut.GetAllByUserAsync(userId: 1)).ToList();

        // Assert
        result.Should().HaveCount(1);
        result[0].BankAccount.Should().NotBeNull();
        result[0].TransactionType.Should().NotBeNull();
    }

    [Fact]
    public async Task GetAllByUserAsync_ReturnsTransactionsOrderedByDateDescending()
    {
        // Arrange
        var (account, type) = await SeedPrerequisitesAsync(userId: 1, typeName: "ExpType4");
        var older = DateTime.UtcNow.AddDays(-3);
        var newer = DateTime.UtcNow;

        await _sut.AddAsync(MakeTransaction(account.Id, type.Id, "OldUserTx", date: older));
        await _sut.AddAsync(MakeTransaction(account.Id, type.Id, "NewUserTx", date: newer));

        // Act
        var result = (await _sut.GetAllByUserAsync(userId: 1)).ToList();

        // Assert
        result[0].Description.Should().Be("NewUserTx");
        result[1].Description.Should().Be("OldUserTx");
    }

    [Fact]
    public async Task GetAllByUserAsync_IncludesTransfers_LinkedViaAccountFromOrAccountTo()
    {
        // Arrange
        var (accountFrom, type) = await SeedPrerequisitesAsync(userId: 1, typeName: "ExpType5");
        var accountTo = new BankAccount { Name = "Savings", Type = "Savings", Currency = "USD", Balance = 2000m, UserId = 1 };
        _context.BankAccounts.Add(accountTo);
        await _context.SaveChangesAsync();

        // A transfer transaction — no BankAccountId, only AccountFromId and AccountToId
        var transfer = new Transaction
        {
            Description = "Transfer",
            Amount = 200m,
            AmountTo = 200m,
            TransactionDate = DateTime.UtcNow,
            AccountFromId = accountFrom.Id,
            AccountToId = accountTo.Id,
            TransactionTypeId = type.Id
        };
        await _sut.AddAsync(transfer);

        // Act
        var result = await _sut.GetAllByUserAsync(userId: 1);

        // Assert
        result.Should().HaveCount(1);
        result.First().Description.Should().Be("Transfer");
    }
}
