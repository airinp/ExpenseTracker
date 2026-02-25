namespace ExpenseTracker.Api.Models;

using System.Text.Json.Serialization;

public class BankAccount : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // Checking, Savings, CreditCard, Cash, Investment
    public string Currency { get; set; } = "USD";
    public decimal Balance { get; set; }
    public string Color { get; set; } = "#3B82F6";
    public string Icon { get; set; } = "💳";
    public string Description { get; set; } = string.Empty;
    public string? CardNumber { get; set; } // Last 4 digits or masked, only for CreditCard type
    public bool IsDeleted { get; set; } = false;
    public int? UserId { get; set; }

    // Navigation property — excluded from serialization to prevent circular references
    [JsonIgnore]
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
