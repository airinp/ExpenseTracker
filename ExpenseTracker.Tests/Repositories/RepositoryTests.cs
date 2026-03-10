using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories;

namespace ExpenseTracker.Tests.Repositories;

/// <summary>
/// Tests for the generic Repository&lt;T&gt; base class using TransactionType as the concrete entity.
/// </summary>
public class RepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _context;
    private readonly TransactionTypeRepository _sut;

    public RepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new AppDbContext(options);
        _context.Database.EnsureCreated();
        _sut = new TransactionTypeRepository(_context);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    private static TransactionType MakeType(string name = "Expense") =>
        new() { Name = name, Description = "Test type" };

    // ── AddAsync ────────────────────────────────────────────────────────────

    [Fact]
    public async Task AddAsync_PersistsEntity_AndReturnsWithGeneratedId()
    {
        // Arrange
        var type = MakeType("Expense");

        // Act
        var result = await _sut.AddAsync(type);

        // Assert
        result.Id.Should().BeGreaterThan(0);
        result.Name.Should().Be("Expense");
    }

    [Fact]
    public async Task AddAsync_EntityIsRetrievableAfterSave()
    {
        // Arrange
        var type = MakeType("Income");

        // Act
        await _sut.AddAsync(type);
        var fetched = await _sut.GetByIdAsync(type.Id);

        // Assert
        fetched.Should().NotBeNull();
        fetched!.Name.Should().Be("Income");
    }

    // ── GetByIdAsync ────────────────────────────────────────────────────────

    [Fact]
    public async Task GetByIdAsync_ReturnsEntity_WhenExists()
    {
        // Arrange
        var type = await _sut.AddAsync(MakeType());

        // Act
        var result = await _sut.GetByIdAsync(type.Id);

        // Assert
        result.Should().NotBeNull();
        result!.Id.Should().Be(type.Id);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNull_WhenNotFound()
    {
        // Act
        var result = await _sut.GetByIdAsync(999);

        // Assert
        result.Should().BeNull();
    }

    // ── GetAllAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAllAsync_ReturnsAllEntities()
    {
        // Arrange
        await _sut.AddAsync(MakeType("Expense"));
        await _sut.AddAsync(MakeType("Income"));

        // Act
        var result = await _sut.GetAllAsync();

        // Assert
        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task GetAllAsync_ReturnsEmpty_WhenNoEntities()
    {
        // Act
        var result = await _sut.GetAllAsync();

        // Assert
        result.Should().BeEmpty();
    }

    // ── UpdateAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task UpdateAsync_PersistsChanges()
    {
        // Arrange
        var type = await _sut.AddAsync(MakeType("OldName"));
        type.Name = "NewName";

        // Act
        var result = await _sut.UpdateAsync(type);

        // Assert
        result.Name.Should().Be("NewName");

        _context.ChangeTracker.Clear();
        var fromDb = await _sut.GetByIdAsync(type.Id);
        fromDb!.Name.Should().Be("NewName");
    }

    // ── DeleteAsync ─────────────────────────────────────────────────────────

    [Fact]
    public async Task DeleteAsync_RemovesEntity_AndReturnsTrue()
    {
        // Arrange
        var type = await _sut.AddAsync(MakeType());

        // Act
        var result = await _sut.DeleteAsync(type.Id);

        // Assert
        result.Should().BeTrue();
        _context.ChangeTracker.Clear();
        (await _sut.GetByIdAsync(type.Id)).Should().BeNull();
    }

    [Fact]
    public async Task DeleteAsync_ReturnsFalse_WhenEntityNotFound()
    {
        // Act
        var result = await _sut.DeleteAsync(999);

        // Assert
        result.Should().BeFalse();
    }
}
