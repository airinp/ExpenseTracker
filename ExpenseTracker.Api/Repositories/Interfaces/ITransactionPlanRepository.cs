using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Repositories.Interfaces;

/// <summary>Repository interface for TransactionPlan entities.</summary>
public interface ITransactionPlanRepository : IRepository<TransactionPlan>
{
    /// <summary>Returns all active plans for the given user, ordered newest first.</summary>
    Task<IEnumerable<TransactionPlan>> GetAllByUserAsync(int userId);

    /// <summary>Returns active plans for a user filtered to a specific year-month.</summary>
    Task<IEnumerable<TransactionPlan>> GetByUserAndMonthAsync(int userId, string yearMonth);

    /// <summary>Returns a single active plan by ID scoped to the user.</summary>
    Task<TransactionPlan?> GetByIdAndUserAsync(int id, int userId);
}
