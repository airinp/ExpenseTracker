using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;

namespace ExpenseTracker.Api.Repositories;

public class BankAccountRepository : Repository<BankAccount>, IBankAccountRepository
{
    private readonly AppDbContext _context;

    public BankAccountRepository(AppDbContext context) : base(context)
    {
        _context = context;
    }

    public override async Task<BankAccount?> GetByIdAsync(int id)
    {
        return await _context.BankAccounts
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == id && !b.IsDeleted);
    }

    public override async Task<IEnumerable<BankAccount>> GetAllAsync()
    {
        return await _context.BankAccounts
            .Where(b => !b.IsDeleted)
            .ToListAsync();
    }

    public override async Task<bool> DeleteAsync(int id)
    {
        var account = await _context.BankAccounts.FindAsync(id);
        if (account == null) return false;
        account.IsDeleted = true;
        account.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RestoreAsync(int id)
    {
        var account = await _context.BankAccounts.FindAsync(id);
        if (account == null || !account.IsDeleted) return false;
        account.IsDeleted = false;
        account.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<BankAccount>> GetAllByUserAsync(int userId, bool includeDeleted = false)
    {
        return await _context.BankAccounts
            .Where(b => b.UserId == userId && (includeDeleted || !b.IsDeleted))
            .ToListAsync();
    }

    public async Task<IEnumerable<BankAccount>> GetAllDeletedByUserAsync(int userId)
    {
        return await _context.BankAccounts
            .Where(b => b.UserId == userId && b.IsDeleted)
            .ToListAsync();
    }

    public async Task AdjustBalanceAsync(int accountId, decimal delta)
    {
        var now = DateTime.UtcNow;
        int rows = await _context.BankAccounts
            .Where(b => b.Id == accountId)
            .ExecuteUpdateAsync(s => s
                .SetProperty(b => b.Balance,   b => b.Balance + delta)
                .SetProperty(b => b.UpdatedAt, now));

        if (rows == 0)
            throw new InvalidOperationException($"Bank account {accountId} not found.");
    }
}
