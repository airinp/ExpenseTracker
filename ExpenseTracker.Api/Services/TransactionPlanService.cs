using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Services;

/// <summary>Business logic for TransactionPlan management.</summary>
public class TransactionPlanService : ITransactionPlanService
{
    private readonly ITransactionPlanRepository _repository;

    public TransactionPlanService(ITransactionPlanRepository repository)
    {
        _repository = repository;
    }

    /// <inheritdoc/>
    public Task<IEnumerable<TransactionPlan>> GetAllByUserAsync(int userId)
        => _repository.GetAllByUserAsync(userId);

    /// <inheritdoc/>
    public Task<IEnumerable<TransactionPlan>> GetByUserAndMonthAsync(int userId, string yearMonth)
        => _repository.GetByUserAndMonthAsync(userId, yearMonth);

    /// <inheritdoc/>
    public Task<TransactionPlan?> GetByIdAndUserAsync(int id, int userId)
        => _repository.GetByIdAndUserAsync(id, userId);

    /// <inheritdoc/>
    public async Task<TransactionPlan> CreateAsync(TransactionPlan plan)
    {
        plan.CreatedAt = DateTime.UtcNow;
        plan.UpdatedAt = DateTime.UtcNow;
        return await _repository.AddAsync(plan);
    }

    /// <inheritdoc/>
    public async Task<TransactionPlan?> UpdateAsync(int id, int userId, TransactionPlan update)
    {
        var existing = await _repository.GetByIdAndUserAsync(id, userId);
        if (existing is null) return null;

        existing.Amount     = update.Amount;
        existing.Note       = update.Note;
        existing.CategoryId = update.CategoryId;
        existing.UpdatedAt  = DateTime.UtcNow;

        await _repository.UpdateAsync(existing);
        return existing;
    }

    /// <inheritdoc/>
    public async Task<bool> DeleteAsync(int id, int userId)
    {
        var existing = await _repository.GetByIdAndUserAsync(id, userId);
        if (existing is null) return false;

        existing.IsDeleted  = true;
        existing.UpdatedAt  = DateTime.UtcNow;
        await _repository.UpdateAsync(existing);
        return true;
    }
}
