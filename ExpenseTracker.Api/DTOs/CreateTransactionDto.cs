namespace ExpenseTracker.Api.DTOs;

public class CreateTransactionDto
{
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime TransactionDate { get; set; }
    public int? CategoryId { get; set; }
    public int TransactionTypeId { get; set; }
    public int? BankAccountId { get; set; }
}

public class UpdateTransactionDto
{
    public int Id { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateTime TransactionDate { get; set; }
    public int? CategoryId { get; set; }
    public int TransactionTypeId { get; set; }
    public int? BankAccountId { get; set; }
    public int? AccountFromId { get; set; }
    public int? AccountToId { get; set; }
    public decimal? AmountTo { get; set; }
}
