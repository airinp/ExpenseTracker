using FluentAssertions;
using Moq;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services;

namespace ExpenseTracker.Tests.Services;

public class CategoryServiceTests
{
    private readonly Mock<ICategoryRepository> _repo = new();
    private readonly CategoryService _sut;

    public CategoryServiceTests() => _sut = new CategoryService(_repo.Object);

    private static Category MakeCat(int id = 1) =>
        new() { Id = id, Name = "Food", CategoryType = "Expense", UserId = 1 };

    [Fact]
    public async Task GetByIdAsync_ReturnsCategory()
    {
        var cat = MakeCat();
        _repo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(cat);

        var result = await _sut.GetByIdAsync(1);

        result.Should().BeSameAs(cat);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNullWhenMissing()
    {
        _repo.Setup(r => r.GetByIdAsync(99)).ReturnsAsync((Category?)null);

        var result = await _sut.GetByIdAsync(99);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetAllAsync_ReturnsList()
    {
        _repo.Setup(r => r.GetAllAsync()).ReturnsAsync(new List<Category> { MakeCat() });

        var result = await _sut.GetAllAsync();

        result.Should().HaveCount(1);
    }

    [Fact]
    public async Task CreateAsync_DelegatesToRepository()
    {
        var cat = MakeCat();
        _repo.Setup(r => r.AddAsync(cat)).ReturnsAsync(cat);

        var result = await _sut.CreateAsync(cat);

        result.Should().BeSameAs(cat);
    }

    [Fact]
    public async Task UpdateAsync_DelegatesToRepository()
    {
        var cat = MakeCat();
        _repo.Setup(r => r.UpdateAsync(cat)).ReturnsAsync(cat);

        var result = await _sut.UpdateAsync(cat);

        result.Should().BeSameAs(cat);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue()
    {
        _repo.Setup(r => r.DeleteAsync(1)).ReturnsAsync(true);

        var result = await _sut.DeleteAsync(1);

        result.Should().BeTrue();
    }

    [Fact]
    public async Task GetAllForUserAsync_DelegatesToRepository()
    {
        _repo.Setup(r => r.GetAllForUserAsync(5)).ReturnsAsync(new List<Category> { MakeCat() });

        var result = await _sut.GetAllForUserAsync(5);

        result.Should().HaveCount(1);
        _repo.Verify(r => r.GetAllForUserAsync(5), Times.Once);
    }

    [Fact]
    public async Task GetByNameForUserAsync_DelegatesToRepository()
    {
        var cat = MakeCat();
        _repo.Setup(r => r.GetByNameForUserAsync("Food", 1)).ReturnsAsync(cat);

        var result = await _sut.GetByNameForUserAsync("Food", 1);

        result.Should().BeSameAs(cat);
    }
}
