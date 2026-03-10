using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Moq;
using ExpenseTracker.Api.Middleware;

namespace ExpenseTracker.Tests.Middleware;

public class ErrorHandlingMiddlewareTests
{
    private readonly Mock<ILogger<ErrorHandlingMiddleware>> _logger = new();
    private readonly Mock<IWebHostEnvironment> _env = new();

    private ErrorHandlingMiddleware Build(RequestDelegate next) =>
        new(next, _logger.Object);

    private DefaultHttpContext CreateContext(bool isDevelopment = true)
    {
        _env.Setup(e => e.EnvironmentName).Returns(isDevelopment ? "Development" : "Production");
        
        var services = new ServiceCollection();
        services.AddSingleton(_env.Object);
        
        var ctx = new DefaultHttpContext { RequestServices = services.BuildServiceProvider() };
        ctx.Response.Body = new MemoryStream();
        
        return ctx;
    }

    // ── Happy path ────────────────────────────────────────────────────────

    [Fact]
    public async Task InvokeAsync_NoException_CallsNextAndDoesNotAlterResponse()
    {
        var nextCalled = false;
        var middleware = Build(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var ctx = new DefaultHttpContext();
        await middleware.InvokeAsync(ctx);

        nextCalled.Should().BeTrue();
        ctx.Response.StatusCode.Should().Be(200); // unchanged default
    }

    // ── Exception path ────────────────────────────────────────────────────

    [Fact]
    public async Task InvokeAsync_ExceptionThrown_Returns500()
    {
        var middleware = Build(_ => throw new InvalidOperationException("boom"));
        var ctx = CreateContext();

        await middleware.InvokeAsync(ctx);

        ctx.Response.StatusCode.Should().Be(500);
        ctx.Response.ContentType.Should().Contain("application/json");
    }

    [Fact]
    public async Task InvokeAsync_ExceptionThrown_LogsError()
    {
        var middleware = Build(_ => throw new Exception("test error"));
        var ctx = CreateContext();

        await middleware.InvokeAsync(ctx);

        _logger.Verify(
            x => x.Log(
                LogLevel.Error,
                It.IsAny<EventId>(),
                It.Is<It.IsAnyType>((v, _) => v != null),
                It.IsAny<Exception>(),
                It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
            Times.Once);
    }

    [Fact]
    public async Task InvokeAsync_ExceptionThrown_ResponseBodyContainsMessage()
    {
        var middleware = Build(_ => throw new Exception("specific error message"));
        var ctx = CreateContext(isDevelopment: true);

        await middleware.InvokeAsync(ctx);

        ctx.Response.Body.Seek(0, SeekOrigin.Begin);
        var body = await new StreamReader(ctx.Response.Body).ReadToEndAsync();
        body.Should().Contain("specific error message");
    }

    [Fact]
    public async Task InvokeAsync_ExceptionThrown_InProduction_DoesNotExposeExceptionMessage()
    {
        // Arrange — simulate Production environment
        var middleware = Build(_ => throw new Exception("Internal DB connection string"));
        var ctx = CreateContext(isDevelopment: false);

        // Act
        await middleware.InvokeAsync(ctx);

        // Assert — raw exception message must NOT appear; generic message returned instead
        ctx.Response.Body.Seek(0, SeekOrigin.Begin);
        var body = await new StreamReader(ctx.Response.Body).ReadToEndAsync();
        body.Should().NotContain("Internal DB connection string");
        body.Should().Contain("An error occurred while processing your request");
    }
}
