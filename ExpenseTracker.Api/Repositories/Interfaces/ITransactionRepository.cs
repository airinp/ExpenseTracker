using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Repositories.Interfaces;

public interface ITransactionRepository : IRepository<Transaction>
{
    Task<IEnumerable<Transaction>> GetAllByUserAsync(int userId);
}
