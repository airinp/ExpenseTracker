using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Tests.Controllers;

public class TransactionTypesControllerTests
{
    private readonly Mock<ITransactionTypeService> _svc = new();
    private readonly TransactionTypesController    _sut;

    public TransactionTypesControllerTests() => _sut = new TransactionTypesController(_svc.Object);

    private static TransactionType MakeType(int id = 1) => new() { Id = id, Name = "Expense" };

    // ── GetAll ────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAll_Returns200WithList()
    {
        _svc.Setup(s => s.GetAllAsync()).ReturnsAsync(new List<TransactionType> { MakeType() });

        var result = await _sut.GetAll();

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task GetAll_Throws_Returns500()
    {
        _svc.Setup(s => s.GetAllAsync()).ThrowsAsync(new Exception("db fail"));

        var result = await _sut.GetAll();

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }
}
