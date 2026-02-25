using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using ExpenseTracker.Api.Models.Common;

namespace ExpenseTracker.Api.Controllers;

/// <summary>
/// Shared base for all API controllers. Provides a user-ID helper and a
/// uniform try/catch wrapper so each action body stays free of boilerplate.
/// </summary>
public abstract class ApiControllerBase : ControllerBase
{
    /// <summary>Returns the authenticated user's ID from the current JWT claim.</summary>
    protected int GetCurrentUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    /// <summary>
    /// Executes <paramref name="action"/> inside a try/catch.
    /// Any unhandled exception produces a standardised 500 response.
    /// </summary>
    protected async Task<ActionResult<T>> ExecuteAsync<T>(Func<Task<ActionResult<T>>> action)
    {
        try
        {
            return await action();
        }
        catch (Exception ex)
        {
            return StatusCode(500, ApiResponse<object>.FailureResponse(
                "An unexpected error occurred.", new[] { ex.Message }));
        }
    }
}
