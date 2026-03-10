using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Api.DTOs;

/// <summary>DTO for creating a new TransactionPlan.</summary>
public class CreateTransactionPlanDto
{
    /// <summary>Year-month in "YYYY-MM" format (e.g. "2026-03").</summary>
    [Required(ErrorMessage = "YearMonth is required.")]
    [RegularExpression(@"^\d{4}-(0[1-9]|1[0-2])$", ErrorMessage = "YearMonth must be in YYYY-MM format.")]
    public string YearMonth { get; set; } = string.Empty;

    /// <summary>Budget amount. Must be greater than zero.</summary>
    [Required(ErrorMessage = "Amount is required.")]
    [Range(0.01, 1_000_000, ErrorMessage = "Amount must be between 0.01 and 1,000,000.")]
    public decimal Amount { get; set; }

    /// <summary>Optional note for context.</summary>
    [StringLength(200, ErrorMessage = "Note cannot exceed 200 characters.")]
    public string? Note { get; set; }

    /// <summary>Optional category this plan is scoped to. Null = general plan.</summary>
    public int? CategoryId { get; set; }
}
