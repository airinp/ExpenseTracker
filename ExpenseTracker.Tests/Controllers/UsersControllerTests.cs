using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.DTOs;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Tests.Helpers;

namespace ExpenseTracker.Tests.Controllers;

public class UsersControllerTests : IDisposable
{
    private readonly AppDbContext   _db;
    private readonly UsersController _sut;
    private readonly User _user;

    public UsersControllerTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        _db = new AppDbContext(options);

        _user = new User
        {
            Id           = 1,
            Username     = "alice",
            Email        = "alice@test.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("secret"),
            Role         = "User",
            PreferredCurrency = "USD"
        };
        _db.Users.Add(_user);
        _db.SaveChanges();

        _sut = new UsersController(_db);
        ControllerTestHelper.SetCurrentUser(_sut, userId: 1);
    }

    public void Dispose() => _db.Dispose();

    // ── GetProfile ────────────────────────────────────────────────────────

    [Fact]
    public async Task GetProfile_Existing_Returns200WithDto()
    {
        var result = await _sut.GetProfile();

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);
        var body = (ApiResponse<UserProfileDto>)ok.Value!;
        body.Data!.Username.Should().Be("alice");
        body.Data.Email.Should().Be("alice@test.com");
        body.Data.PreferredCurrency.Should().Be("USD");
    }

    [Fact]
    public async Task GetProfile_UserNotFound_Returns404()
    {
        ControllerTestHelper.SetCurrentUser(_sut, userId: 999);

        var result = await _sut.GetProfile();

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    // ── UpdatePreferredCurrency ───────────────────────────────────────────

    [Fact]
    public async Task UpdatePreferredCurrency_ValidCode_Returns200()
    {
        var result = await _sut.UpdatePreferredCurrency(new UpdatePreferredCurrencyDto { PreferredCurrency = "eur" });

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);

        var saved = await _db.Users.FindAsync(1);
        saved!.PreferredCurrency.Should().Be("EUR"); // uppercased
    }

    [Fact]
    public async Task UpdatePreferredCurrency_UserNotFound_Returns404()
    {
        ControllerTestHelper.SetCurrentUser(_sut, userId: 999);

        var result = await _sut.UpdatePreferredCurrency(new UpdatePreferredCurrencyDto { PreferredCurrency = "EUR" });

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    // ── UpdateProfile ─────────────────────────────────────────────────────

    [Fact]
    public async Task UpdateProfile_NewEmail_Returns200WithUpdatedDto()
    {
        var result = await _sut.UpdateProfile(new UpdateProfileDto { Email = "new@test.com" });

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);
        var body = (ApiResponse<UserProfileDto>)ok.Value!;
        body.Data!.Email.Should().Be("new@test.com");

        var saved = await _db.Users.FindAsync(1);
        saved!.Email.Should().Be("new@test.com");
    }

    [Fact]
    public async Task UpdateProfile_EmailTakenByOther_Returns400()
    {
        // add second user with the target email
        _db.Users.Add(new User { Id = 2, Username = "bob", Email = "bob@test.com", PasswordHash = "x", Role = "User" });
        await _db.SaveChangesAsync();

        var result = await _sut.UpdateProfile(new UpdateProfileDto { Email = "bob@test.com" });

        (result.Result as BadRequestObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task UpdateProfile_UserNotFound_Returns404()
    {
        ControllerTestHelper.SetCurrentUser(_sut, userId: 999);

        var result = await _sut.UpdateProfile(new UpdateProfileDto { Email = "x@x.com" });

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }

    // ── ChangePassword ────────────────────────────────────────────────────

    [Fact]
    public async Task ChangePassword_CorrectCurrentPassword_Returns200()
    {
        var result = await _sut.ChangePassword(new ChangePasswordDto
        {
            CurrentPassword    = "secret",
            NewPassword        = "newsecret",
            ConfirmNewPassword = "newsecret"
        });

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);

        var saved = await _db.Users.FindAsync(1);
        BCrypt.Net.BCrypt.Verify("newsecret", saved!.PasswordHash).Should().BeTrue();
    }

    [Fact]
    public async Task ChangePassword_WrongCurrentPassword_Returns400()
    {
        var result = await _sut.ChangePassword(new ChangePasswordDto
        {
            CurrentPassword    = "wrong",
            NewPassword        = "new",
            ConfirmNewPassword = "new"
        });

        (result.Result as BadRequestObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task ChangePassword_UserNotFound_Returns404()
    {
        ControllerTestHelper.SetCurrentUser(_sut, userId: 999);

        var result = await _sut.ChangePassword(new ChangePasswordDto
        {
            CurrentPassword    = "secret",
            NewPassword        = "new",
            ConfirmNewPassword = "new"
        });

        (result.Result as NotFoundObjectResult).Should().NotBeNull();
    }
}
