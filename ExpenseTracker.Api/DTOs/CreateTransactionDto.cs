using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Api.DTOs;

public class CreateTransactionDto
{
    [Required(ErrorMessage = "Description is required")]
    [StringLength(500, MinimumLength = 1, ErrorMessage = "Description must be between 1 and 500 characters")]
    public string Description { get; set; } = string.Empty;
    
    [Required(ErrorMessage = "Amount is required")]
    [Range(typeof(decimal), "-999999999", "999999999", ErrorMessage = "Amount must be within valid range")]
    public decimal Amount { get; set; }
    
    [Required(ErrorMessage = "Transaction date is required")]
    public DateTime TransactionDate { get; set; }
    
    public int? CategoryId { get; set; }
    
    [Required(ErrorMessage = "Transaction type is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Invalid transaction type")]
    public int TransactionTypeId { get; set; }
    
    public int? BankAccountId { get; set; }
}

public class UpdateTransactionDto
{
    public int Id { get; set; }
    
    [Required(ErrorMessage = "Description is required")]
    [StringLength(500, MinimumLength = 1, ErrorMessage = "Description must be between 1 and 500 characters")]
    public string Description { get; set; } = string.Empty;
    
    [Required(ErrorMessage = "Amount is required")]
    [Range(typeof(decimal), "-999999999", "999999999", ErrorMessage = "Amount must be within valid range")]
    public decimal Amount { get; set; }
    
    [Required(ErrorMessage = "Transaction date is required")]
    public DateTime TransactionDate { get; set; }
    
    public int? CategoryId { get; set; }
    
    [Required(ErrorMessage = "Transaction type is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Invalid transaction type")]
    public int TransactionTypeId { get; set; }
    
    public int? BankAccountId { get; set; }
    public int? AccountFromId { get; set; }
    public int? AccountToId { get; set; }
    
    [Range(typeof(decimal), "0.01", "999999999", ErrorMessage = "Amount must be positive")]
    public decimal? AmountTo { get; set; }
}
