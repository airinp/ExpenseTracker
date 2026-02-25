using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Services;

public class CategoryService : ICategoryService
{
    private readonly ICategoryRepository _repository;

    public CategoryService(ICategoryRepository repository)
    {
        _repository = repository;
    }

    public async Task<Category?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<IEnumerable<Category>> GetAllAsync()
    {
        return await _repository.GetAllAsync();
    }

    public async Task<Category> CreateAsync(Category entity)
    {
        return await _repository.AddAsync(entity);
    }

    public async Task<Category> UpdateAsync(Category entity)
    {
        return await _repository.UpdateAsync(entity);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await _repository.DeleteAsync(id);
    }

    public async Task<IEnumerable<Category>> GetAllForUserAsync(int userId)
    {
        return await _repository.GetAllForUserAsync(userId);
    }

    public async Task<Category?> GetByNameForUserAsync(string name, int userId)
    {
        return await _repository.GetByNameForUserAsync(name, userId);
    }
}
