using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace ExpenseTracker.Api.Models;

/// <summary>
/// Represents a monthly budget plan for a specific expense category.
/// </summary>
public class TransactionPlan : BaseEntity
{
    /// <summary>
    /// The year-month this plan applies to, in "YYYY-MM" format (e.g. "2026-03").
    /// </summary>
    [Required]
    [StringLength(7, MinimumLength = 7)]
    public string YearMonth { get; set; } = string.Empty;

    /// <summary>
    /// The budgeted amount for the category in this month.
    /// </summary>
    [Required]
    public decimal Amount { get; set; }

    /// <summary>
    /// Optional user note for the plan.
    /// </summary>
    [StringLength(200)]
    public string? Note { get; set; }

    /// <summary>
    /// Soft-delete flag.
    /// </summary>
    public bool IsDeleted { get; set; } = false;

    // ── Relationships ────────────────────────────────────────────────────────

    [Required]
    public int UserId { get; set; }

    [ForeignKey(nameof(UserId))]
    [JsonIgnore]
    public User? User { get; set; }

    public int? CategoryId { get; set; }

    [ForeignKey(nameof(CategoryId))]
    public Category? Category { get; set; }
}
