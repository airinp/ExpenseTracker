using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Services;

public class TransactionTypeService : ITransactionTypeService
{
    private readonly ITransactionTypeRepository _repository;

    public TransactionTypeService(ITransactionTypeRepository repository)
    {
        _repository = repository;
    }

    public async Task<TransactionType?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<IEnumerable<TransactionType>> GetAllAsync()
    {
        return await _repository.GetAllAsync();
    }

    public async Task<TransactionType> CreateAsync(TransactionType entity)
    {
        return await _repository.AddAsync(entity);
    }

    public async Task<TransactionType> UpdateAsync(TransactionType entity)
    {
        return await _repository.UpdateAsync(entity);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await _repository.DeleteAsync(id);
    }
}
