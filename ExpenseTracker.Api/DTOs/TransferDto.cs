using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Api.DTOs;

public class TransferDto
{
    [Required(ErrorMessage = "Description is required")]
    [StringLength(500, MinimumLength = 1, ErrorMessage = "Description must be between 1 and 500 characters")]
    public string Description { get; set; } = string.Empty;
    
    [Required(ErrorMessage = "Amount is required")]
    [Range(typeof(decimal), "0.01", "999999999", ErrorMessage = "Amount must be positive")]
    public decimal Amount { get; set; }
    
    [Required(ErrorMessage = "Transaction date is required")]
    public DateTime TransactionDate { get; set; }
    
    public int? CategoryId { get; set; }
    
    [Required(ErrorMessage = "Transaction type is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Invalid transaction type")]
    public int TransactionTypeId { get; set; }
    
    [Required(ErrorMessage = "Source account is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Invalid source account")]
    public int AccountFromId { get; set; }
    
    [Required(ErrorMessage = "Destination account is required")]
    [Range(1, int.MaxValue, ErrorMessage = "Invalid destination account")]
    public int AccountToId { get; set; }
    
    [Range(typeof(decimal), "0.01", "999999999", ErrorMessage = "Amount must be positive")]
    public decimal? AmountTo { get; set; }
}
