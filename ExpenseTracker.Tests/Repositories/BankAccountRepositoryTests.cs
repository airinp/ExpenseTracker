using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories;

namespace ExpenseTracker.Tests.Repositories;

public class BankAccountRepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _context;
    private readonly BankAccountRepository _sut;

    public BankAccountRepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new AppDbContext(options);
        _context.Database.EnsureCreated();
        _sut = new BankAccountRepository(_context);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    private static BankAccount MakeAccount(
        string name = "Checking",
        int userId = 1,
        bool isDeleted = false,
        decimal balance = 100m) =>
        new()
        {
            Name = name,
            Type = "Checking",
            Currency = "USD",
            Balance = balance,
            UserId = userId,
            IsDeleted = isDeleted
        };

    // ── GetByIdAsync (override) ─────────────────────────────────────────────

    [Fact]
    public async Task GetByIdAsync_ReturnsAccount_WhenExists()
    {
        // Arrange
        var added = await _sut.AddAsync(MakeAccount());

        // Act
        var result = await _sut.GetByIdAsync(added.Id);

        // Assert
        result.Should().NotBeNull();
        result!.Name.Should().Be("Checking");
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenSoftDeleted()
    {
        // Arrange
        var added = await _sut.AddAsync(MakeAccount(isDeleted: true));

        // Act
        var result = await _sut.GetByIdAsync(added.Id);

        // Assert
        result.Should().BeNull();
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenNotFound()
    {
        // Act
        var result = await _sut.GetByIdAsync(999);

        // Assert
        result.Should().BeNull();
    }

    // ── GetAllAsync (override) ──────────────────────────────────────────────

    [Fact]
    public async Task GetAllAsync_ExcludesSoftDeletedAccounts()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount("Active"));
        await _sut.AddAsync(MakeAccount("Deleted", isDeleted: true));

        // Act
        var result = await _sut.GetAllAsync();

        // Assert
        result.Should().HaveCount(1);
        result.First().Name.Should().Be("Active");
    }

    [Fact]
    public async Task GetAllAsync_ReturnsEmpty_WhenAllDeleted()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount(isDeleted: true));

        // Act
        var result = await _sut.GetAllAsync();

        // Assert
        result.Should().BeEmpty();
    }

    // ── DeleteAsync (soft delete override) ─────────────────────────────────

    [Fact]
    public async Task DeleteAsync_SetsIsDeleted_AndReturnsTrue()
    {
        // Arrange
        var added = await _sut.AddAsync(MakeAccount());

        // Act
        var result = await _sut.DeleteAsync(added.Id);

        // Assert
        result.Should().BeTrue();
        _context.ChangeTracker.Clear();
        var fromDb = await _context.BankAccounts.FindAsync(added.Id);
        fromDb!.IsDeleted.Should().BeTrue();
    }

    [Fact]
    public async Task DeleteAsync_ReturnsFalse_WhenNotFound()
    {
        // Act
        var result = await _sut.DeleteAsync(999);

        // Assert
        result.Should().BeFalse();
    }

    [Fact]
    public async Task DeleteAsync_SetsUpdatedAt_OnSoftDelete()
    {
        // Arrange
        var before = DateTime.UtcNow.AddSeconds(-1);
        var added = await _sut.AddAsync(MakeAccount());

        // Act
        await _sut.DeleteAsync(added.Id);

        // Assert
        _context.ChangeTracker.Clear();
        var fromDb = await _context.BankAccounts.FindAsync(added.Id);
        fromDb!.UpdatedAt.Should().BeAfter(before);
    }

    // ── RestoreAsync ────────────────────────────────────────────────────────

    [Fact]
    public async Task RestoreAsync_ClearsIsDeleted_AndReturnsTrue()
    {
        // Arrange
        var added = await _sut.AddAsync(MakeAccount(isDeleted: true));

        // Act
        var result = await _sut.RestoreAsync(added.Id);

        // Assert
        result.Should().BeTrue();
        _context.ChangeTracker.Clear();
        var fromDb = await _context.BankAccounts.FindAsync(added.Id);
        fromDb!.IsDeleted.Should().BeFalse();
    }

    [Fact]
    public async Task RestoreAsync_ReturnsFalse_WhenNotFound()
    {
        // Act
        var result = await _sut.RestoreAsync(999);

        // Assert
        result.Should().BeFalse();
    }

    [Fact]
    public async Task RestoreAsync_ReturnsFalse_WhenAccountNotDeleted()
    {
        // Arrange — account is active (IsDeleted = false)
        var added = await _sut.AddAsync(MakeAccount(isDeleted: false));

        // Act
        var result = await _sut.RestoreAsync(added.Id);

        // Assert
        result.Should().BeFalse();
    }

    // ── GetAllByUserAsync ───────────────────────────────────────────────────

    [Fact]
    public async Task GetAllByUserAsync_ReturnsOnlyActiveAccountsForUser_ByDefault()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount("User1Active",  userId: 1));
        await _sut.AddAsync(MakeAccount("User1Deleted", userId: 1, isDeleted: true));
        await _sut.AddAsync(MakeAccount("User2Active",  userId: 2));

        // Act
        var result = await _sut.GetAllByUserAsync(1);

        // Assert
        result.Should().HaveCount(1);
        result.First().Name.Should().Be("User1Active");
    }

    [Fact]
    public async Task GetAllByUserAsync_IncludesDeleted_WhenFlagIsTrue()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount("Active",  userId: 1));
        await _sut.AddAsync(MakeAccount("Deleted", userId: 1, isDeleted: true));

        // Act
        var result = await _sut.GetAllByUserAsync(1, includeDeleted: true);

        // Assert
        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetAllByUserAsync_ReturnsEmpty_WhenUserHasNoAccounts()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount(userId: 2));

        // Act
        var result = await _sut.GetAllByUserAsync(99);

        // Assert
        result.Should().BeEmpty();
    }

    // ── GetAllDeletedByUserAsync ────────────────────────────────────────────

    [Fact]
    public async Task GetAllDeletedByUserAsync_ReturnsOnlyDeletedAccountsForUser()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount("Active",  userId: 1));
        await _sut.AddAsync(MakeAccount("Deleted", userId: 1, isDeleted: true));
        await _sut.AddAsync(MakeAccount("OtherUserDeleted", userId: 2, isDeleted: true));

        // Act
        var result = await _sut.GetAllDeletedByUserAsync(1);

        // Assert
        result.Should().HaveCount(1);
        result.First().Name.Should().Be("Deleted");
    }

    [Fact]
    public async Task GetAllDeletedByUserAsync_ReturnsEmpty_WhenNoDeletedAccounts()
    {
        // Arrange
        await _sut.AddAsync(MakeAccount("Active", userId: 1));

        // Act
        var result = await _sut.GetAllDeletedByUserAsync(1);

        // Assert
        result.Should().BeEmpty();
    }

    // ── AdjustBalanceAsync ──────────────────────────────────────────────────

    [Fact]
    public async Task AdjustBalanceAsync_IncreasesBalance_ByPositiveDelta()
    {
        // Arrange
        var added = await _sut.AddAsync(MakeAccount(balance: 100m));

        // Act
        await _sut.AdjustBalanceAsync(added.Id, 50m);

        // Assert
        _context.ChangeTracker.Clear();
        var fromDb = await _context.BankAccounts
            .AsNoTracking()
            .FirstAsync(b => b.Id == added.Id);
        fromDb.Balance.Should().Be(150m);
    }

    [Fact]
    public async Task AdjustBalanceAsync_DecreasesBalance_ByNegativeDelta()
    {
        // Arrange
        var added = await _sut.AddAsync(MakeAccount(balance: 100m));

        // Act
        await _sut.AdjustBalanceAsync(added.Id, -30m);

        // Assert
        _context.ChangeTracker.Clear();
        var fromDb = await _context.BankAccounts
            .AsNoTracking()
            .FirstAsync(b => b.Id == added.Id);
        fromDb.Balance.Should().Be(70m);
    }

    [Fact]
    public async Task AdjustBalanceAsync_ThrowsInvalidOperationException_WhenAccountNotFound()
    {
        // Act & Assert
        await _sut.Invoking(r => r.AdjustBalanceAsync(999, 50m))
            .Should().ThrowAsync<InvalidOperationException>()
            .WithMessage("*999*");
    }
}
