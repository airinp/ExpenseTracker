namespace ExpenseTracker.Api.Models;

using System.Text.Json.Serialization;

public class Category : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? Icon { get; set; }
    /// <summary>"Expense", "Income", or "Transfer"</summary>
    public string CategoryType { get; set; } = "Expense";
    /// <summary>True for built-in categories visible to all users; cannot be deleted.</summary>
    public bool IsSystem { get; set; } = false;
    /// <summary>Null for system categories; set to the owning user for custom ones.</summary>
    public int? UserId { get; set; }

    // Navigation property — excluded from serialization to prevent circular references
    [JsonIgnore]
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
