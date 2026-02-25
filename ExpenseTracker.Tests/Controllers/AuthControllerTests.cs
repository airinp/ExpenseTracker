using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.DTOs.Auth;
using ExpenseTracker.Api.Models.Common;

namespace ExpenseTracker.Tests.Controllers;

public class AuthControllerTests : IDisposable
{
    private readonly AppDbContext _db;
    private readonly AuthController _sut;

    public AuthControllerTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        _db = new AppDbContext(options);

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["JwtSettings:SecretKey"]       = "super-secret-key-for-unit-tests-min32chars!",
                ["JwtSettings:Issuer"]          = "ExpenseTracker",
                ["JwtSettings:Audience"]        = "ExpenseTrackerUsers",
                ["JwtSettings:ExpiresInHours"]  = "24",
            })
            .Build();

        _sut = new AuthController(_db, config);
    }

    public void Dispose() => _db.Dispose();

    // ── Register ──────────────────────────────────────────────────────────

    [Fact]
    public async Task Register_ValidData_Returns200WithToken()
    {
        var dto = new RegisterDto { Username = "alice", Email = "alice@test.com", Password = "pass123" };

        var result = await _sut.Register(dto);

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);
        var body = (ApiResponse<AuthResponseDto>)ok.Value!;
        body.Success.Should().BeTrue();
        body.Data!.Token.Should().NotBeNullOrWhiteSpace();
        body.Data.Username.Should().Be("alice");
    }

    [Fact]
    public async Task Register_DuplicateUsername_Returns400()
    {
        await _sut.Register(new RegisterDto { Username = "bob", Email = "bob@test.com", Password = "pass" });

        var result = await _sut.Register(new RegisterDto { Username = "bob", Email = "other@test.com", Password = "pass" });

        var bad = result.Result as BadRequestObjectResult;
        bad.Should().NotBeNull();
    }

    [Fact]
    public async Task Register_DuplicateEmail_Returns400()
    {
        await _sut.Register(new RegisterDto { Username = "carol", Email = "carol@test.com", Password = "pass" });

        var result = await _sut.Register(new RegisterDto { Username = "carol2", Email = "carol@test.com", Password = "pass" });

        var bad = result.Result as BadRequestObjectResult;
        bad.Should().NotBeNull();
    }

    // ── Login ─────────────────────────────────────────────────────────────

    [Fact]
    public async Task Login_ValidCredentials_Returns200WithToken()
    {
        await _sut.Register(new RegisterDto { Username = "dave", Email = "dave@test.com", Password = "secret" });

        var result = await _sut.Login(new LoginDto { Username = "dave", Password = "secret" });

        var ok = (result.Result as OkObjectResult)!;
        ok.StatusCode.Should().Be(200);
        var body = (ApiResponse<AuthResponseDto>)ok.Value!;
        body.Success.Should().BeTrue();
        body.Data!.Token.Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public async Task Login_WrongPassword_Returns401()
    {
        await _sut.Register(new RegisterDto { Username = "eve", Email = "eve@test.com", Password = "correct" });

        var result = await _sut.Login(new LoginDto { Username = "eve", Password = "wrong" });

        (result.Result as UnauthorizedObjectResult).Should().NotBeNull();
    }

    [Fact]
    public async Task Login_UnknownUsername_Returns401()
    {
        var result = await _sut.Login(new LoginDto { Username = "nobody", Password = "pass" });

        (result.Result as UnauthorizedObjectResult).Should().NotBeNull();
    }
}
