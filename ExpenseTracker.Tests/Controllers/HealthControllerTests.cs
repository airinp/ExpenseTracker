using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Models.Common;

namespace ExpenseTracker.Tests.Controllers;

public class HealthControllerTests
{
    private readonly HealthController _sut = new();

    [Fact]
    public void Get_Returns200WithHealthyStatus()
    {
        var result = _sut.Get();

        var ok = result.Result as OkObjectResult;
        ok.Should().NotBeNull();
        ok!.StatusCode.Should().Be(200);

        var body     = ok.Value!;
        var statusProp = body.GetType().GetProperty("status");
        statusProp.Should().NotBeNull();
        statusProp!.GetValue(body).Should().Be("healthy");
    }
}
