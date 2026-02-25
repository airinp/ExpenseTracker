using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace ExpenseTracker.Tests.Helpers;

/// <summary>
/// Helpers that wire up a controller with an authenticated user claim.
/// </summary>
public static class ControllerTestHelper
{
    /// <summary>Sets the User principal on the controller so ClaimTypes.NameIdentifier resolves.</summary>
    public static void SetCurrentUser(ControllerBase controller, int userId = 1)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(ClaimTypes.Name, "testuser"),
            new Claim(ClaimTypes.Email, "test@example.com"),
            new Claim(ClaimTypes.Role, "User"),
        };

        var identity  = new ClaimsIdentity(claims, "Test");
        var principal = new ClaimsPrincipal(identity);

        controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = principal }
        };
    }
}
