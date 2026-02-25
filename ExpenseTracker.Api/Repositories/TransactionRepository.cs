using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;

namespace ExpenseTracker.Api.Repositories;

public class TransactionRepository : Repository<Transaction>, ITransactionRepository
{
    private readonly AppDbContext _context;

    public TransactionRepository(AppDbContext context) : base(context)
    {
        _context = context;
    }

    // Override to include all navigation properties
    public new async Task<IEnumerable<Transaction>> GetAllAsync()
    {
        return await _context.Transactions
            .Include(t => t.Category)
            .Include(t => t.TransactionType)
            .Include(t => t.BankAccount)
            .Include(t => t.AccountFrom)
            .Include(t => t.AccountTo)
            .OrderByDescending(t => t.TransactionDate)
            .ToListAsync();
    }

    private IQueryable<int> UserAccountIds(int userId) =>
        _context.BankAccounts.Where(b => b.UserId == userId).Select(b => b.Id);

    private IQueryable<Transaction> UserTransactions(int userId)
    {
        var accountIds = UserAccountIds(userId);
        return _context.Transactions
            .Where(t =>
                (t.BankAccountId != null && accountIds.Contains(t.BankAccountId.Value)) ||
                (t.AccountFromId != null && accountIds.Contains(t.AccountFromId.Value)) ||
                (t.AccountToId   != null && accountIds.Contains(t.AccountToId.Value)));
    }

    public async Task<IEnumerable<Transaction>> GetAllByUserAsync(int userId)
    {
        return await UserTransactions(userId)
            .Include(t => t.Category)
            .Include(t => t.TransactionType)
            .Include(t => t.BankAccount)
            .Include(t => t.AccountFrom)
            .Include(t => t.AccountTo)
            .OrderByDescending(t => t.TransactionDate)
            .ToListAsync();
    }
}
