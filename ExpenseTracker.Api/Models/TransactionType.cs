namespace ExpenseTracker.Api.Models;

using System.Text.Json.Serialization;

public class TransactionType : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    // Navigation property — excluded from serialization to prevent circular references
    [JsonIgnore]
    public ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
