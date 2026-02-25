using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.DTOs;
using ExpenseTracker.Api.Models.Common;

namespace ExpenseTracker.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/users")]
public class UsersController : ApiControllerBase
{
    private readonly AppDbContext _context;

    public UsersController(AppDbContext context)
    {
        _context = context;
    }

    // GET /api/users/me
    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> GetProfile()
    {
        var user = await _context.Users.FindAsync(GetCurrentUserId());
        if (user == null)
            return NotFound(ApiResponse<UserProfileDto>.FailureResponse("User not found"));

        return Ok(ApiResponse<UserProfileDto>.SuccessResponse(new UserProfileDto
        {
            Id                = user.Id,
            Username          = user.Username,
            Email             = user.Email,
            Role              = user.Role,
            CreatedAt         = user.CreatedAt,
            PreferredCurrency = user.PreferredCurrency,
        }));
    }

    // PUT /api/users/me/preferred-currency
    [HttpPut("me/preferred-currency")]
    public async Task<ActionResult<ApiResponse<bool>>> UpdatePreferredCurrency([FromBody] UpdatePreferredCurrencyDto dto)
    {
        var user = await _context.Users.FindAsync(GetCurrentUserId());
        if (user == null)
            return NotFound(ApiResponse<bool>.FailureResponse("User not found"));

        user.PreferredCurrency = dto.PreferredCurrency.ToUpperInvariant();
        user.UpdatedAt         = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(ApiResponse<bool>.SuccessResponse(true, "Preferred currency updated"));
    }

    // PUT /api/users/me
    [HttpPut("me")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> UpdateProfile([FromBody] UpdateProfileDto dto)
    {
        var userId = GetCurrentUserId();
        var user = await _context.Users.FindAsync(userId);
        if (user == null)
            return NotFound(ApiResponse<UserProfileDto>.FailureResponse("User not found"));

        // Check email uniqueness (excluding self)
        if (await _context.Users.AnyAsync(u => u.Email == dto.Email && u.Id != userId))
            return BadRequest(ApiResponse<UserProfileDto>.FailureResponse(
                "Email taken", new[] { "A user with this email already exists." }));

        user.Email     = dto.Email;
        user.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(ApiResponse<UserProfileDto>.SuccessResponse(new UserProfileDto
        {
            Id                = user.Id,
            Username          = user.Username,
            Email             = user.Email,
            Role              = user.Role,
            CreatedAt         = user.CreatedAt,
            PreferredCurrency = user.PreferredCurrency,
        }, "Profile updated successfully"));
    }

    // PUT /api/users/me/password
    [HttpPut("me/password")]
    public async Task<ActionResult<ApiResponse<bool>>> ChangePassword([FromBody] ChangePasswordDto dto)
    {
        var user = await _context.Users.FindAsync(GetCurrentUserId());
        if (user == null)
            return NotFound(ApiResponse<bool>.FailureResponse("User not found"));

        if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            return BadRequest(ApiResponse<bool>.FailureResponse(
                "Wrong password", new[] { "Current password is incorrect." }));

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
        user.UpdatedAt    = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(ApiResponse<bool>.SuccessResponse(true, "Password changed successfully"));
    }
}
