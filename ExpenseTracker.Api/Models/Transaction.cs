namespace ExpenseTracker.Api.Models;

public class Transaction : BaseEntity
{
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime TransactionDate { get; set; }

    // Foreign keys
    public int TransactionTypeId { get; set; }
    public int? CategoryId { get; set; }
    public int? BankAccountId { get; set; }
    public int? AccountFromId { get; set; }  // Transfer: source account
    public int? AccountToId { get; set; }    // Transfer: destination account
    public decimal? AmountTo { get; set; }   // Transfer: destination amount (cross-currency)

    // Navigation properties
    public TransactionType? TransactionType { get; set; }
    public Category? Category { get; set; }
    public BankAccount? BankAccount { get; set; }
    public BankAccount? AccountFrom { get; set; }
    public BankAccount? AccountTo { get; set; }
}
