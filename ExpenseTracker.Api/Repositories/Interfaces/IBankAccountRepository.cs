using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Repositories.Interfaces;

public interface IBankAccountRepository : IRepository<BankAccount>
{
    Task<bool> RestoreAsync(int id);
    Task<IEnumerable<BankAccount>> GetAllByUserAsync(int userId, bool includeDeleted = false);
    Task<IEnumerable<BankAccount>> GetAllDeletedByUserAsync(int userId);
    Task AdjustBalanceAsync(int accountId, decimal delta);
}
