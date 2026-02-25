using FluentAssertions;
using Moq;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services;

namespace ExpenseTracker.Tests.Services;

public class BankAccountServiceTests
{
    private readonly Mock<IBankAccountRepository> _repo = new();
    private readonly BankAccountService _sut;

    public BankAccountServiceTests() => _sut = new BankAccountService(_repo.Object);

    private static BankAccount MakeAccount(int id = 1) =>
        new() { Id = id, Name = "Checking", Currency = "USD", Balance = 100m, UserId = 1 };

    [Fact]
    public async Task GetByIdAsync_ReturnsAccount()
    {
        var acct = MakeAccount();
        _repo.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(acct);

        var result = await _sut.GetByIdAsync(1);

        result.Should().BeSameAs(acct);
    }

    [Fact]
    public async Task GetByIdAsync_ReturnsNullWhenNotFound()
    {
        _repo.Setup(r => r.GetByIdAsync(99)).ReturnsAsync((BankAccount?)null);

        var result = await _sut.GetByIdAsync(99);

        result.Should().BeNull();
    }

    [Fact]
    public async Task GetAllAsync_ReturnsList()
    {
        var list = new List<BankAccount> { MakeAccount(1), MakeAccount(2) };
        _repo.Setup(r => r.GetAllAsync()).ReturnsAsync(list);

        var result = await _sut.GetAllAsync();

        result.Should().HaveCount(2);
    }

    [Fact]
    public async Task CreateAsync_DelegatesToRepository()
    {
        var acct = MakeAccount();
        _repo.Setup(r => r.AddAsync(acct)).ReturnsAsync(acct);

        var result = await _sut.CreateAsync(acct);

        result.Should().BeSameAs(acct);
        _repo.Verify(r => r.AddAsync(acct), Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_DelegatesToRepository()
    {
        var acct = MakeAccount();
        _repo.Setup(r => r.UpdateAsync(acct)).ReturnsAsync(acct);

        var result = await _sut.UpdateAsync(acct);

        result.Should().BeSameAs(acct);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsTrue()
    {
        _repo.Setup(r => r.DeleteAsync(1)).ReturnsAsync(true);

        var result = await _sut.DeleteAsync(1);

        result.Should().BeTrue();
    }

    [Fact]
    public async Task RestoreAsync_ReturnsTrue()
    {
        _repo.Setup(r => r.RestoreAsync(1)).ReturnsAsync(true);

        var result = await _sut.RestoreAsync(1);

        result.Should().BeTrue();
    }

    [Fact]
    public async Task GetAllByUserAsync_DelegatesToRepository()
    {
        _repo.Setup(r => r.GetAllByUserAsync(7, false)).ReturnsAsync(new List<BankAccount>());

        await _sut.GetAllByUserAsync(7);

        _repo.Verify(r => r.GetAllByUserAsync(7, false), Times.Once);
    }

    [Fact]
    public async Task GetAllDeletedByUserAsync_DelegatesToRepository()
    {
        _repo.Setup(r => r.GetAllDeletedByUserAsync(7)).ReturnsAsync(new List<BankAccount>());

        await _sut.GetAllDeletedByUserAsync(7);

        _repo.Verify(r => r.GetAllDeletedByUserAsync(7), Times.Once);
    }

    [Fact]
    public async Task AdjustBalanceAsync_DelegatesToRepository()
    {
        _repo.Setup(r => r.AdjustBalanceAsync(1, 50m)).Returns(Task.CompletedTask);

        await _sut.AdjustBalanceAsync(1, 50m);

        _repo.Verify(r => r.AdjustBalanceAsync(1, 50m), Times.Once);
    }
}
