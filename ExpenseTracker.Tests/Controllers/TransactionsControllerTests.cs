using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.DTOs;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;
using ExpenseTracker.Tests.Helpers;

namespace ExpenseTracker.Tests.Controllers;

public class TransactionsControllerTests
{
    private readonly Mock<ITransactionService>  _txSvc  = new();
    private readonly Mock<IBankAccountService>  _accSvc = new();
    private readonly TransactionsController     _sut;

    public TransactionsControllerTests()
    {
        _sut = new TransactionsController(_txSvc.Object, _accSvc.Object);
        ControllerTestHelper.SetCurrentUser(_sut, userId: 1);
    }

    private static Transaction MakeTx(int id = 1) =>
        new() { Id = id, Description = "Coffee", Amount = -5m, TransactionTypeId = 2, BankAccountId = 10 };

    private static Transaction MakeTransfer(int id = 5) =>
        new() { Id = id, Description = "Transfer", Amount = 100m, TransactionTypeId = 3,
                AccountFromId = 1, AccountToId = 2, AmountTo = 85m };
    
    private BankAccount MakeAccount(int id, int userId = 1) =>
        new() { Id = id, Name = "Test Account", Type = "Checking", Balance = 1000m, UserId = userId };

    // ── GetAll ────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAll_Returns200()
    {
        _txSvc.Setup(s => s.GetAllByUserAsync(1)).ReturnsAsync(new List<Transaction> { MakeTx() });

        var result = await _sut.GetAll();

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task GetAll_Throws_Returns500()
    {
        _txSvc.Setup(s => s.GetAllByUserAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.GetAll();

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Create ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Create_WithBankAccount_AdjustsBalanceAndReturns201()
    {
        _accSvc.Setup(s => s.GetByIdAsync(10)).ReturnsAsync(MakeAccount(10, userId: 1));
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ReturnsAsync(MakeTx());
        _accSvc.Setup(s => s.AdjustBalanceAsync(10, -5m)).Returns(Task.CompletedTask);

        var dto = new CreateTransactionDto
        {
            Description = "Coffee", Amount = -5m,
            TransactionTypeId = 2, BankAccountId = 10,
            TransactionDate = DateTime.UtcNow
        };

        var result = await _sut.Create(dto);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        _accSvc.Verify(s => s.AdjustBalanceAsync(10, -5m), Times.Once);
    }

    [Fact]
    public async Task Create_NoBankAccount_NoBalanceAdjustment()
    {
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ReturnsAsync(MakeTx());

        var dto = new CreateTransactionDto
        {
            Description = "Misc", Amount = 10m,
            TransactionTypeId = 1, BankAccountId = null,
            TransactionDate = DateTime.UtcNow
        };

        await _sut.Create(dto);

        _accSvc.Verify(s => s.AdjustBalanceAsync(It.IsAny<int>(), It.IsAny<decimal>()), Times.Never);
    }

    [Fact]
    public async Task Create_Throws_Returns500()
    {
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ThrowsAsync(new Exception());

        var result = await _sut.Create(new CreateTransactionDto());

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Update ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Update_RegularToRegular_AdjustsBalancesAndReturns200()
    {
        var existing = MakeTx(); // BankAccountId=10, Amount=-5
        _txSvc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _accSvc.Setup(s => s.GetAllByUserAsync(1, true)).ReturnsAsync(new List<BankAccount> { MakeAccount(10) });
        _txSvc.Setup(s => s.UpdateAsync(It.IsAny<Transaction>())).ReturnsAsync(existing);
        _accSvc.Setup(s => s.AdjustBalanceAsync(It.IsAny<int>(), It.IsAny<decimal>())).Returns(Task.CompletedTask);

        var dto = new UpdateTransactionDto
        {
            Description = "Tea", Amount = -3m, TransactionTypeId = 2,
            BankAccountId = 10, TransactionDate = DateTime.UtcNow
        };

        var result = await _sut.Update(1, dto);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        // Reverse old: +5 on account 10; apply new: -3 on account 10
        _accSvc.Verify(s => s.AdjustBalanceAsync(10, 5m), Times.Once);
        _accSvc.Verify(s => s.AdjustBalanceAsync(10, -3m), Times.Once);
    }

    [Fact]
    public async Task Update_TransferToTransfer_AdjustsAllAccounts()
    {
        var existing = MakeTransfer(); // From=1, To=2, Amount=100, AmountTo=85
        _txSvc.Setup(s => s.GetByIdAsync(5)).ReturnsAsync(existing);
        _accSvc.Setup(s => s.GetAllByUserAsync(1, true)).ReturnsAsync(new List<BankAccount> { MakeAccount(1), MakeAccount(2) });
        _txSvc.Setup(s => s.UpdateAsync(It.IsAny<Transaction>())).ReturnsAsync(existing);
        _accSvc.Setup(s => s.AdjustBalanceAsync(It.IsAny<int>(), It.IsAny<decimal>())).Returns(Task.CompletedTask);

        var dto = new UpdateTransactionDto
        {
            Description = "Transfer", Amount = 200m, TransactionTypeId = 3,
            AccountFromId = 1, AccountToId = 2, AmountTo = 180m,
            TransactionDate = DateTime.UtcNow
        };

        var result = await _sut.Update(5, dto);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Update_NotFound_Returns404()
    {
        _txSvc.Setup(s => s.GetByIdAsync(99)).ReturnsAsync((Transaction?)null);

        var result = await _sut.Update(99, new UpdateTransactionDto());

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Update_Throws_Returns500()
    {
        _txSvc.Setup(s => s.GetByIdAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.Update(1, new UpdateTransactionDto());

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Delete ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Delete_RegularTx_ReversesBalanceAndReturns200()
    {
        var existing = MakeTx(); // BankAccountId=10, Amount=-5
        _txSvc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _accSvc.Setup(s => s.GetAllByUserAsync(1, true)).ReturnsAsync(new List<BankAccount> { MakeAccount(10) });
        _txSvc.Setup(s => s.DeleteAsync(1)).ReturnsAsync(true);
        _accSvc.Setup(s => s.AdjustBalanceAsync(10, 5m)).Returns(Task.CompletedTask);

        var result = await _sut.Delete(1);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        _accSvc.Verify(s => s.AdjustBalanceAsync(10, 5m), Times.Once);
    }

    [Fact]
    public async Task Delete_TransferTx_ReversesFromAndToBalances()
    {
        var existing = MakeTransfer(); // From=1, To=2, Amount=100, AmountTo=85
        _txSvc.Setup(s => s.GetByIdAsync(5)).ReturnsAsync(existing);
        _accSvc.Setup(s => s.GetAllByUserAsync(1, true)).ReturnsAsync(new List<BankAccount> { MakeAccount(1), MakeAccount(2) });
        _txSvc.Setup(s => s.DeleteAsync(5)).ReturnsAsync(true);
        _accSvc.Setup(s => s.AdjustBalanceAsync(It.IsAny<int>(), It.IsAny<decimal>())).Returns(Task.CompletedTask);

        var result = await _sut.Delete(5);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        // restore source: +100 on From; restore destination: -85 on To
        _accSvc.Verify(s => s.AdjustBalanceAsync(1, 100m), Times.Once);
        _accSvc.Verify(s => s.AdjustBalanceAsync(2, -85m), Times.Once);
    }

    [Fact]
    public async Task Delete_NotFound_Returns404()
    {
        _txSvc.Setup(s => s.GetByIdAsync(99)).ReturnsAsync((Transaction?)null);

        var result = await _sut.Delete(99);

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Delete_Throws_Returns500()
    {
        _txSvc.Setup(s => s.GetByIdAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.Delete(1);

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── CreateTransfer ────────────────────────────────────────────────────

    [Fact]
    public async Task CreateTransfer_Returns201AndAdjustsBothAccounts()
    {
        _accSvc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(MakeAccount(1, userId: 1));
        _accSvc.Setup(s => s.GetByIdAsync(2)).ReturnsAsync(MakeAccount(2, userId: 1));
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ReturnsAsync(MakeTransfer());
        _accSvc.Setup(s => s.AdjustBalanceAsync(It.IsAny<int>(), It.IsAny<decimal>())).Returns(Task.CompletedTask);

        var dto = new TransferDto
        {
            Description = "Transfer", Amount = 100m, AmountTo = 85m,
            TransactionTypeId = 3, AccountFromId = 1, AccountToId = 2,
            TransactionDate = DateTime.UtcNow
        };

        var result = await _sut.CreateTransfer(dto);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        _accSvc.Verify(s => s.AdjustBalanceAsync(1, -100m), Times.Once);
        _accSvc.Verify(s => s.AdjustBalanceAsync(2, 85m), Times.Once);
    }

    [Fact]
    public async Task CreateTransfer_NoAmountTo_UsesSameAmount()
    {
        _accSvc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(MakeAccount(1, userId: 1));
        _accSvc.Setup(s => s.GetByIdAsync(2)).ReturnsAsync(MakeAccount(2, userId: 1));
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ReturnsAsync(MakeTransfer());
        _accSvc.Setup(s => s.AdjustBalanceAsync(It.IsAny<int>(), It.IsAny<decimal>())).Returns(Task.CompletedTask);

        var dto = new TransferDto
        {
            Description = "Transfer", Amount = 50m, AmountTo = null,
            TransactionTypeId = 3, AccountFromId = 1, AccountToId = 2,
            TransactionDate = DateTime.UtcNow
        };

        await _sut.CreateTransfer(dto);

        _accSvc.Verify(s => s.AdjustBalanceAsync(1, -50m), Times.Once);
        _accSvc.Verify(s => s.AdjustBalanceAsync(2, 50m), Times.Once);
    }

    [Fact]
    public async Task CreateTransfer_Throws_Returns500()
    {
        _accSvc.Setup(s => s.GetByIdAsync(It.IsAny<int>())).ReturnsAsync(MakeAccount(1, userId: 1));
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ThrowsAsync(new Exception());

        var result = await _sut.CreateTransfer(new TransferDto { AccountFromId = 1, AccountToId = 2 });

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }
}
