using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Api.DTOs;

/// <summary>DTO for updating an existing TransactionPlan.</summary>
public class UpdateTransactionPlanDto
{
    /// <summary>Revised budget amount. Must be greater than zero.</summary>
    [Required(ErrorMessage = "Amount is required.")]
    [Range(0.01, 1_000_000, ErrorMessage = "Amount must be between 0.01 and 1,000,000.")]
    public decimal Amount { get; set; }

    /// <summary>Optional note for context.</summary>
    [StringLength(200, ErrorMessage = "Note cannot exceed 200 characters.")]
    public string? Note { get; set; }

    /// <summary>Optional category to re-assign the plan to.</summary>
    public int? CategoryId { get; set; }
}
