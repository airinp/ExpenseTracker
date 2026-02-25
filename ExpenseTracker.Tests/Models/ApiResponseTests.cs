using FluentAssertions;
using ExpenseTracker.Api.Models.Common;

namespace ExpenseTracker.Tests.Models;

public class ApiResponseTests
{
    [Fact]
    public void SuccessResponse_SetsSuccessTrueAndData()
    {
        var response = ApiResponse<string>.SuccessResponse("hello", "done");

        response.Success.Should().BeTrue();
        response.Data.Should().Be("hello");
        response.Message.Should().Be("done");
        response.Errors.Should().BeEmpty();
    }

    [Fact]
    public void SuccessResponse_UsesDefaultMessage()
    {
        var response = ApiResponse<int>.SuccessResponse(42);

        response.Message.Should().Be("Operation successful");
    }

    [Fact]
    public void FailureResponse_SetsSuccessFalseAndErrors()
    {
        var response = ApiResponse<string>.FailureResponse("bad", "err1", "err2");

        response.Success.Should().BeFalse();
        response.Data.Should().BeNull();
        response.Message.Should().Be("bad");
        response.Errors.Should().ContainInOrder("err1", "err2");
    }

    [Fact]
    public void FailureResponse_NoErrors_EmptyList()
    {
        var response = ApiResponse<bool>.FailureResponse("failed");

        response.Errors.Should().BeEmpty();
    }

    [Fact]
    public void ErrorResponse_SetsSuccessFalseAndOptionalErrors()
    {
        var errors  = new List<string> { "x", "y" };
        var response = ApiResponse<string>.ErrorResponse("oops", errors);

        response.Success.Should().BeFalse();
        response.Message.Should().Be("oops");
        response.Errors.Should().HaveCount(2);
    }

    [Fact]
    public void ErrorResponse_NullErrors_EmptyList()
    {
        var response = ApiResponse<string>.ErrorResponse("oops");

        response.Errors.Should().BeEmpty();
    }

    [Fact]
    public void Constructor_TwoArgs_InitialisesCorrectly()
    {
        var response = new ApiResponse<int>(true, "msg", 99);

        response.Success.Should().BeTrue();
        response.Message.Should().Be("msg");
        response.Data.Should().Be(99);
        response.Errors.Should().BeEmpty();
    }

    [Fact]
    public void Constructor_FourArgs_InitialisesWithErrors()
    {
        var errs     = new List<string> { "e1" };
        var response = new ApiResponse<int>(false, "fail", 0, errs);

        response.Errors.Should().Contain("e1");
    }
}
