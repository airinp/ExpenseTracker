using FluentAssertions;
using Moq;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services;

namespace ExpenseTracker.Tests.Services;

public class TransactionServiceTests
{
    private readonly Mock<ITransactionRepository> _repo = new();
    private readonly TransactionService _sut;

    public TransactionServiceTests() => _sut = new TransactionService(_repo.Object);

    private static Transaction MakeTx(int id = 1) =>
        new() { Id = id, Description = "Coffee", Amount = -5m, TransactionTypeId = 2 };

    [Fact]
    public async Task GetByIdAsync_ReturnsTx()
    {
        var tx = MakeTx();
        _repo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(tx);

        var result = await _sut.GetByIdAsync(1);

        result.Should().BeSameAs(tx);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNullWhenNotFound()
    {
        _repo.Setup(r => r.GetByIdAsync(99)).ReturnsAsync((Transaction?)null);

        (await _sut.GetByIdAsync(99)).Should().BeNull();
    }

    [Fact]
    public async Task GetAllAsync_ReturnsList()
    {
        _repo.Setup(r => r.GetAllAsync()).ReturnsAsync(new List<Transaction> { MakeTx() });

        var result = await _sut.GetAllAsync();

        result.Should().HaveCount(1);
    }

    [Fact]
    public async Task CreateAsync_DelegatesToRepository()
    {
        var tx = MakeTx();
        _repo.Setup(r => r.AddAsync(tx)).ReturnsAsync(tx);

        var result = await _sut.CreateAsync(tx);

        result.Should().BeSameAs(tx);
    }

    [Fact]
    public async Task UpdateAsync_DelegatesToRepository()
    {
        var tx = MakeTx();
        _repo.Setup(r => r.UpdateAsync(tx)).ReturnsAsync(tx);

        var result = await _sut.UpdateAsync(tx);

        result.Should().BeSameAs(tx);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue()
    {
        _repo.Setup(r => r.DeleteAsync(1)).ReturnsAsync(true);

        (await _sut.DeleteAsync(1)).Should().BeTrue();
    }

    [Fact]
    public async Task GetAllByUserAsync_DelegatesToRepository()
    {
        _repo.Setup(r => r.GetAllByUserAsync(7)).ReturnsAsync(new List<Transaction> { MakeTx() });

        var result = await _sut.GetAllByUserAsync(7);

        result.Should().HaveCount(1);
    }
}
