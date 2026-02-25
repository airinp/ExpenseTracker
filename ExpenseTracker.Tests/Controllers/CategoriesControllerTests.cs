using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;
using ExpenseTracker.Tests.Helpers;

namespace ExpenseTracker.Tests.Controllers;

public class CategoriesControllerTests
{
    private readonly Mock<ICategoryService> _svc = new();
    private readonly CategoriesController   _sut;

    public CategoriesControllerTests()
    {
        _sut = new CategoriesController(_svc.Object);
        ControllerTestHelper.SetCurrentUser(_sut, userId: 1);
    }

    private static Category UserCat(int id = 1, string name = "Food") =>
        new() { Id = id, Name = name, IsSystem = false, UserId = 1 };

    private static Category SystemCat(int id = 10) =>
        new() { Id = id, Name = "Salary", IsSystem = true, UserId = null };

    // ── GetAll ────────────────────────────────────────────────────────────

    [Fact]
    public async Task GetAll_Returns200()
    {
        _svc.Setup(s => s.GetAllForUserAsync(1)).ReturnsAsync(new List<Category> { UserCat() });

        var result = await _sut.GetAll();

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task GetAll_Throws_Returns500()
    {
        _svc.Setup(s => s.GetAllForUserAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.GetAll();

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Create ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Create_NewCategory_Returns201()
    {
        _svc.Setup(s => s.GetByNameForUserAsync("Food", 1)).ReturnsAsync((Category?)null);
        var cat = UserCat();
        _svc.Setup(s => s.CreateAsync(It.IsAny<Category>())).ReturnsAsync(cat);

        var result = await _sut.Create(new Category { Name = "Food" });

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Create_DuplicateName_Returns409()
    {
        _svc.Setup(s => s.GetByNameForUserAsync("Food", 1)).ReturnsAsync(UserCat());

        var result = await _sut.Create(new Category { Name = "Food" });

        (result.Result as ConflictObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Create_Throws_Returns500()
    {
        _svc.Setup(s => s.GetByNameForUserAsync(It.IsAny<string>(), 1)).ThrowsAsync(new Exception());

        var result = await _sut.Create(new Category { Name = "Oops" });

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Update ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Update_ValidUserCat_Returns200()
    {
        var existing = UserCat();
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _svc.Setup(s => s.GetByNameForUserAsync("NewFood", 1)).ReturnsAsync((Category?)null);
        _svc.Setup(s => s.UpdateAsync(It.IsAny<Category>())).ReturnsAsync(existing);

        var result = await _sut.Update(1, new Category { Name = "NewFood" });

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Update_NotFound_Returns404()
    {
        _svc.Setup(s => s.GetByIdAsync(99)).ReturnsAsync((Category?)null);

        var result = await _sut.Update(99, new Category { Name = "X" });

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Update_SystemCat_ReturnsForbid()
    {
        _svc.Setup(s => s.GetByIdAsync(10)).ReturnsAsync(SystemCat());

        var result = await _sut.Update(10, new Category { Name = "X" });

        result.Result.Should().BeOfType<ForbidResult>();
    }

    [Fact]
    public async Task Update_DifferentUser_Returns404()
    {
        var foreign = new Category { Id = 5, Name = "X", IsSystem = false, UserId = 999 };
        _svc.Setup(s => s.GetByIdAsync(5)).ReturnsAsync(foreign);

        var result = await _sut.Update(5, new Category { Name = "X" });

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Update_DuplicateName_Returns409()
    {
        var existing = UserCat();
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(existing);
        _svc.Setup(s => s.GetByNameForUserAsync("Other", 1))
            .ReturnsAsync(new Category { Id = 2, Name = "Other", IsSystem = false, UserId = 1 });

        var result = await _sut.Update(1, new Category { Name = "Other" });

        (result.Result as ConflictObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Update_Throws_Returns500()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.Update(1, new Category { Name = "X" });

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }

    // ── Delete ────────────────────────────────────────────────────────────

    [Fact]
    public async Task Delete_UserCat_Returns200()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(UserCat());
        _svc.Setup(s => s.DeleteAsync(1)).ReturnsAsync(true);

        var result = await _sut.Delete(1);

        (result.Result as OkObjectResult)!.StatusCode.Should().Be(200);
    }

    [Fact]
    public async Task Delete_NotFound_Returns404()
    {
        _svc.Setup(s => s.GetByIdAsync(99)).ReturnsAsync((Category?)null);

        var result = await _sut.Delete(99);

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Delete_SystemCat_ReturnsForbid()
    {
        _svc.Setup(s => s.GetByIdAsync(10)).ReturnsAsync(SystemCat());

        var result = await _sut.Delete(10);

        result.Result.Should().BeOfType<ForbidResult>();
    }

    [Fact]
    public async Task Delete_DifferentUser_Returns404()
    {
        var foreign = new Category { Id = 5, IsSystem = false, UserId = 999 };
        _svc.Setup(s => s.GetByIdAsync(5)).ReturnsAsync(foreign);

        var result = await _sut.Delete(5);

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Delete_ServiceReturnsFalse_Returns404()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(UserCat());
        _svc.Setup(s => s.DeleteAsync(1)).ReturnsAsync(false);

        var result = await _sut.Delete(1);

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Delete_Throws_Returns500()
    {
        _svc.Setup(s => s.GetByIdAsync(1)).ThrowsAsync(new Exception());

        var result = await _sut.Delete(1);

        (result.Result as ObjectResult)!.StatusCode.Should().Be(500);
    }
}
