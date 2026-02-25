using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Api.DTOs;

public class UpdateProfileDto
{
    [Required, EmailAddress, MaxLength(100)]
    public string Email { get; set; } = string.Empty;
}

public class ChangePasswordDto
{
    [Required]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string NewPassword { get; set; } = string.Empty;

    [Required, Compare(nameof(NewPassword))]
    public string ConfirmNewPassword { get; set; } = string.Empty;
}

public class UserProfileDto
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string PreferredCurrency { get; set; } = "USD";
}

public class UpdatePreferredCurrencyDto
{
    [Required, StringLength(3, MinimumLength = 3)]
    public string PreferredCurrency { get; set; } = "USD";
}
