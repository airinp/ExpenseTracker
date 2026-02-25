using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Services.Interfaces;

public interface ICategoryService : IBaseService<Category>
{
    Task<IEnumerable<Category>> GetAllForUserAsync(int userId);
    Task<Category?> GetByNameForUserAsync(string name, int userId);
}
