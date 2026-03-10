using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;
using ExpenseTracker.Tests.Helpers;

namespace ExpenseTracker.Tests.Controllers;

public class BankAccountsControllerTests
{
    private readonly Mock<IBankAccountService>       _svc  = new();
    private readonly Mock<ITransactionService>       _txSvc = new();
    private readonly Mock<ITransactionTypeService>   _typSvc = new();
    private readonly BankAccountsController          _sut;

    public BankAccountsControllerTests()
    {
        _sut = new BankAccountsController(_svc.Object, _txSvc.Object, _typSvc.Object);
        ControllerTestHelper.SetCurrentUser(_sut, userId: 1);
    }

    private static BankAccount MakeAccount(int id = 1, int userId = 1) =>
        new() { Id = id, Name = "Savings", Currency = "USD", Balance = 500m, UserId = userId };

    // ── GetAll ────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAll_Returns200WithList()
    {
        _svc.Setup(s => s.GetAllByUserAsync(1, false))
            .ReturnsAsync(new List<BankAccount> { MakeAccount() });

        var result = await _sut.GetAll();

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task GetAll_ServiceThrows_Returns500()
    {
        _svc.Setup(s => s.GetAllByUserAsync(1, false)).ThrowsAsync(new Exception("db error"));

        var result = await _sut.GetAll();

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Create ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Create_Returns201()
    {
        var acct = MakeAccount();
        _svc.Setup(s => s.CreateAsync(It.IsAny<BankAccount>())).ReturnsAsync(acct);

        var result = await _sut.Create(acct);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Create_Throws_Returns500()
    {
        _svc.Setup(s => s.CreateAsync(It.IsAny<BankAccount>())).ThrowsAsync(new Exception());

        var result = await _sut.Create(MakeAccount());

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Update ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Update_NotFound_Returns404()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync((BankAccount?)null);

        var result = await _sut.Update(1, MakeAccount());

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Update_WrongUser_Returns404()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(MakeAccount(userId: 999));

        var result = await _sut.Update(1, new BankAccount { Balance = 600m });

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Update_SameBalance_NoCorrection_Returns200()
    {
        var existing = MakeAccount(); // Balance = 500
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _svc.Setup(s => s.UpdateAsync(It.IsAny<BankAccount>())).ReturnsAsync(existing);

        var dto = new BankAccount { Name = "X", Type = "Checking", Currency = "USD", Balance = 500m, Color = "#000", Icon = "💳" };

        var result = await _sut.Update(1, dto);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        _txSvc.Verify(s => s.CreateAsync(It.IsAny<Transaction>()), Times.Never);
    }

    [Fact]
    public async Task Update_BalanceIncreased_CreatesIncomeCorrection()
    {
        var existing = MakeAccount(); // Balance = 500
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _svc.Setup(s => s.UpdateAsync(It.IsAny<BankAccount>())).ReturnsAsync(existing);

        var incomeType = new TransactionType { Id = 2, Name = "Income" };
        _typSvc.Setup(s => s.GetAllAsync()).ReturnsAsync(new List<TransactionType> { incomeType });
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ReturnsAsync(new Transaction());

        var dto = new BankAccount { Name = "X", Type = "Checking", Currency = "USD", Balance = 700m, Color = "#000", Icon = "💳" };

        var result = await _sut.Update(1, dto);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
        _txSvc.Verify(s => s.CreateAsync(It.Is<Transaction>(t => t.Amount == 200m && t.TransactionTypeId == 2)), Times.Once);
    }

    [Fact]
    public async Task Update_BalanceDecreased_CreatesExpenseCorrection()
    {
        var existing = MakeAccount(); // Balance = 500
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _svc.Setup(s => s.UpdateAsync(It.IsAny<BankAccount>())).ReturnsAsync(existing);

        var expenseType = new TransactionType { Id = 1, Name = "Expense" };
        _typSvc.Setup(s => s.GetAllAsync()).ReturnsAsync(new List<TransactionType> { expenseType });
        _txSvc.Setup(s => s.CreateAsync(It.IsAny<Transaction>())).ReturnsAsync(new Transaction());

        var dto = new BankAccount { Balance = 300m };

        var result = await _sut.Update(1, dto);

        _txSvc.Verify(s => s.CreateAsync(It.Is<Transaction>(t => t.Amount == -200m)), Times.Once);
    }

    [Fact]
    public async Task Update_BalanceChanged_NoMatchingType_NoCorrection()
    {
        var existing = MakeAccount(); // Balance = 500
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _svc.Setup(s => s.UpdateAsync(It.IsAny<BankAccount>())).ReturnsAsync(existing);
        _typSvc.Setup(s => s.GetAllAsync()).ReturnsAsync(new List<TransactionType>());

        var result = await _sut.Update(1, new BankAccount { Balance = 600m });

        // No transaction type found → no correction created
        _txSvc.Verify(s => s.CreateAsync(It.IsAny<Transaction>()), Times.Never);
    }

    [Fact]
    public async Task Update_Throws_Returns500()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ThrowsAsync(new Exception("boom"));

        var result = await _sut.Update(1, MakeAccount());

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Delete ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Delete_Existing_Returns200()
    {
        var account = MakeAccount();
        account.UserId = 1;
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(account);
        _svc.Setup(s => s.DeleteAsync(1)).ReturnsAsync(true);

        var result = await _sut.Delete(1);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Delete_NotFound_Returns404()
    {
        _svc.Setup(s => s.DeleteAsync(99)).ReturnsAsync(false);

        var result = await _sut.Delete(99);

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Delete_Throws_Returns500()
    {
        var account = MakeAccount();
        account.UserId = 1;
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(account);
        _svc.Setup(s => s.DeleteAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.Delete(1);

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── GetDeleted ────────────────────────────────────────────────────────

    [Fact]
    public async Task GetDeleted_Returns200()
    {
        _svc.Setup(s => s.GetAllDeletedByUserAsync(1)).ReturnsAsync(new List<BankAccount>());

        var result = await _sut.GetDeleted();

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task GetDeleted_Throws_Returns500()
    {
        _svc.Setup(s => s.GetAllDeletedByUserAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.GetDeleted();

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Restore ───────────────────────────────────────────────────────────

    [Fact]
    public async Task Restore_Existing_Returns200()
    {
        var account = MakeAccount();
        account.UserId = 1;
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(account);
        _svc.Setup(s => s.RestoreAsync(1)).ReturnsAsync(true);

        var result = await _sut.Restore(1);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Restore_NotFound_Returns404()
    {
        _svc.Setup(s => s.RestoreAsync(99)).ReturnsAsync(false);

        var result = await _sut.Restore(99);

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Restore_Throws_Returns500()
    {
        var account = MakeAccount();
        account.UserId = 1;
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(account);
        _svc.Setup(s => s.RestoreAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.Restore(1);

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }
}
