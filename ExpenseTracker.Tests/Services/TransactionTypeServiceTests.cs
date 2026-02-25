using FluentAssertions;
using Moq;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services;

namespace ExpenseTracker.Tests.Services;

public class TransactionTypeServiceTests
{
    private readonly Mock<ITransactionTypeRepository> _repo = new();
    private readonly TransactionTypeService _sut;

    public TransactionTypeServiceTests() => _sut = new TransactionTypeService(_repo.Object);

    private static TransactionType MakeType(int id = 1, string name = "Expense") =>
        new() { Id = id, Name = name };

    [Fact]
    public async Task GetByIdAsync_ReturnsType()
    {
        var type = MakeType();
        _repo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(type);

        var result = await _sut.GetByIdAsync(1);

        result.Should().BeSameAs(type);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNullWhenMissing()
    {
        _repo.Setup(r => r.GetByIdAsync(99)).ReturnsAsync((TransactionType?)null);

        (await _sut.GetByIdAsync(99)).Should().BeNull();
    }

    [Fact]
    public async Task GetAllAsync_ReturnsList()
    {
        var list = new List<TransactionType> { MakeType(1, "Expense"), MakeType(2, "Income") };
        _repo.Setup(r => r.GetAllAsync()).ReturnsAsync(list);

        var result = await _sut.GetAllAsync();

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task CreateAsync_DelegatesToRepository()
    {
        var type = MakeType();
        _repo.Setup(r => r.AddAsync(type)).ReturnsAsync(type);

        var result = await _sut.CreateAsync(type);

        result.Should().BeSameAs(type);
    }

    [Fact]
    public async Task UpdateAsync_DelegatesToRepository()
    {
        var type = MakeType();
        _repo.Setup(r => r.UpdateAsync(type)).ReturnsAsync(type);

        var result = await _sut.UpdateAsync(type);

        result.Should().BeSameAs(type);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue()
    {
        _repo.Setup(r => r.DeleteAsync(1)).ReturnsAsync(true);

        (await _sut.DeleteAsync(1)).Should().BeTrue();
    }
}
