using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Services.Interfaces;

public interface IBankAccountService : IBaseService<BankAccount>
{
    Task<bool> RestoreAsync(int id);
    Task<IEnumerable<BankAccount>> GetAllByUserAsync(int userId, bool includeDeleted = false);
    Task<IEnumerable<BankAccount>> GetAllDeletedByUserAsync(int userId);
    /// <summary>Atomically adds <paramref name="delta"/> to the account balance.</summary>
    Task AdjustBalanceAsync(int accountId, decimal delta);
}
