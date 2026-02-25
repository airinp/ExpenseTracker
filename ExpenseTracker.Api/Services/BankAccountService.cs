using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Services;

public class BankAccountService : IBankAccountService
{
    private readonly IBankAccountRepository _repository;

    public BankAccountService(IBankAccountRepository repository)
    {
        _repository = repository;
    }

    public async Task<BankAccount?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<IEnumerable<BankAccount>> GetAllAsync()
    {
        return await _repository.GetAllAsync();
    }

    public async Task<BankAccount> CreateAsync(BankAccount entity)
    {
        return await _repository.AddAsync(entity);
    }

    public async Task<BankAccount> UpdateAsync(BankAccount entity)
    {
        return await _repository.UpdateAsync(entity);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await _repository.DeleteAsync(id);
    }

    public async Task<bool> RestoreAsync(int id)
    {
        return await _repository.RestoreAsync(id);
    }

    public async Task<IEnumerable<BankAccount>> GetAllByUserAsync(int userId, bool includeDeleted = false)
    {
        return await _repository.GetAllByUserAsync(userId, includeDeleted);
    }

    public async Task<IEnumerable<BankAccount>> GetAllDeletedByUserAsync(int userId)
    {
        return await _repository.GetAllDeletedByUserAsync(userId);
    }

    public async Task AdjustBalanceAsync(int accountId, decimal delta)
    {
        await _repository.AdjustBalanceAsync(accountId, delta);
    }
}
