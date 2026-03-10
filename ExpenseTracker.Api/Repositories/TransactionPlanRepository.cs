using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;

namespace ExpenseTracker.Api.Repositories;

/// <summary>EF Core implementation of <see cref="ITransactionPlanRepository"/>.</summary>
public class TransactionPlanRepository : Repository<TransactionPlan>, ITransactionPlanRepository
{
    private readonly AppDbContext _context;

    public TransactionPlanRepository(AppDbContext context) : base(context)
    {
        _context = context;
    }

    /// <inheritdoc/>
    public async Task<IEnumerable<TransactionPlan>> GetAllByUserAsync(int userId)
    {
        return await _context.TransactionPlans
            .Include(p => p.Category)
            .Where(p => p.UserId == userId && !p.IsDeleted)
            .OrderByDescending(p => p.YearMonth)
            .ThenBy(p => p.Category != null ? p.Category.Name : string.Empty)
            .ToListAsync();
    }

    /// <inheritdoc/>
    public async Task<IEnumerable<TransactionPlan>> GetByUserAndMonthAsync(int userId, string yearMonth)
    {
        return await _context.TransactionPlans
            .Include(p => p.Category)
            .Where(p => p.UserId == userId && p.YearMonth == yearMonth && !p.IsDeleted)
            .OrderBy(p => p.Category != null ? p.Category.Name : string.Empty)
            .ToListAsync();
    }

    /// <inheritdoc/>
    public async Task<TransactionPlan?> GetByIdAndUserAsync(int id, int userId)
    {
        return await _context.TransactionPlans
            .Include(p => p.Category)
            .FirstOrDefaultAsync(p => p.Id == id && p.UserId == userId && !p.IsDeleted);
    }
}
