using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories;

namespace ExpenseTracker.Tests.Repositories;

public class CategoryRepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _context;
    private readonly CategoryRepository _sut;

    public CategoryRepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new AppDbContext(options);
        _context.Database.EnsureCreated();
        _sut = new CategoryRepository(_context);
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    private static Category MakeCategory(string name, bool isSystem, int? userId = null) =>
        new() { Name = name, Description = "Desc", IsSystem = isSystem, UserId = userId };

    // ── GetAllForUserAsync ──────────────────────────────────────────────────

    [Fact]
    public async Task GetAllForUserAsync_ReturnsSystemAndOwnUserCategories()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("SystemFood",  isSystem: true));
        await _sut.AddAsync(MakeCategory("MyCustom",    isSystem: false, userId: 1));
        await _sut.AddAsync(MakeCategory("OtherCustom", isSystem: false, userId: 2));

        // Act
        var result = await _sut.GetAllForUserAsync(userId: 1);

        // Assert
        result.Should().HaveCount(2);
        result.Select(c => c.Name).Should().Contain(new[] { "SystemFood", "MyCustom" });
    }

    [Fact]
    public async Task GetAllForUserAsync_ExcludesOtherUsersCustomCategories()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("User2Cat", isSystem: false, userId: 2));

        // Act
        var result = await _sut.GetAllForUserAsync(userId: 1);

        // Assert
        result.Should().BeEmpty();
    }

    [Fact]
    public async Task GetAllForUserAsync_SystemCategoriesOrderedBeforeCustom()
    {
        // Arrange — add user category first to confirm ordering is by IsSystem, not insertion order
        await _sut.AddAsync(MakeCategory("ZUserCat",   isSystem: false, userId: 1));
        await _sut.AddAsync(MakeCategory("ASystemCat", isSystem: true));

        // Act
        var result = (await _sut.GetAllForUserAsync(userId: 1)).ToList();

        // Assert
        result.First().IsSystem.Should().BeTrue();
        result.Last().IsSystem.Should().BeFalse();
    }

    [Fact]
    public async Task GetAllForUserAsync_CategoriesWithinGroupOrderedByName()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("Zeta", isSystem: true));
        await _sut.AddAsync(MakeCategory("Alpha", isSystem: true));

        // Act
        var result = (await _sut.GetAllForUserAsync(userId: 1)).ToList();

        // Assert
        result[0].Name.Should().Be("Alpha");
        result[1].Name.Should().Be("Zeta");
    }

    [Fact]
    public async Task GetAllForUserAsync_ReturnsEmpty_WhenNoMatchingCategories()
    {
        // Act
        var result = await _sut.GetAllForUserAsync(userId: 99);

        // Assert
        result.Should().BeEmpty();
    }

    // ── GetByNameForUserAsync ───────────────────────────────────────────────

    [Fact]
    public async Task GetByNameForUserAsync_FindsSystemCategory_ForAnyUser()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("Food", isSystem: true));

        // Act
        var result = await _sut.GetByNameForUserAsync("Food", userId: 42);

        // Assert
        result.Should().NotBeNull();
        result!.Name.Should().Be("Food");
    }

    [Fact]
    public async Task GetByNameForUserAsync_FindsOwnUserCategory()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("CustomCat", isSystem: false, userId: 1));

        // Act
        var result = await _sut.GetByNameForUserAsync("CustomCat", userId: 1);

        // Assert
        result.Should().NotBeNull();
    }

    [Fact]
    public async Task GetByNameForUserAsync_ReturnsNull_WhenBelongsToDifferentUser()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("Private", isSystem: false, userId: 2));

        // Act
        var result = await _sut.GetByNameForUserAsync("Private", userId: 1);

        // Assert
        result.Should().BeNull();
    }

    [Fact]
    public async Task GetByNameForUserAsync_ReturnsNull_WhenCategoryDoesNotExist()
    {
        // Act
        var result = await _sut.GetByNameForUserAsync("GhostCategory", userId: 1);

        // Assert
        result.Should().BeNull();
    }

    [Fact]
    public async Task GetByNameForUserAsync_IsCaseSensitive()
    {
        // Arrange
        await _sut.AddAsync(MakeCategory("Food", isSystem: true));

        // Act
        var result = await _sut.GetByNameForUserAsync("food", userId: 1);

        // Assert — SQLite uses BINARY (case-sensitive) collation by default,
        // so "food" does NOT match "Food".
        result.Should().BeNull();
    }
}
