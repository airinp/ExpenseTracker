using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Services.Interfaces;

/// <summary>Service contract for TransactionPlan business operations.</summary>
public interface ITransactionPlanService
{
    Task<IEnumerable<TransactionPlan>> GetAllByUserAsync(int userId);
    Task<IEnumerable<TransactionPlan>> GetByUserAndMonthAsync(int userId, string yearMonth);
    Task<TransactionPlan?> GetByIdAndUserAsync(int id, int userId);
    Task<TransactionPlan> CreateAsync(TransactionPlan plan);
    Task<TransactionPlan?> UpdateAsync(int id, int userId, TransactionPlan update);
    Task<bool> DeleteAsync(int id, int userId);
}
