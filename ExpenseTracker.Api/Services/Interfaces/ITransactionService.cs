using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Services.Interfaces;

public interface ITransactionService : IBaseService<Transaction>
{
    Task<IEnumerable<Transaction>> GetAllByUserAsync(int userId);
}
