using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Repositories.Interfaces;

public interface ICategoryRepository : IRepository<Category>
{
    /// <summary>Returns system categories plus categories owned by the given user.</summary>
    Task<IEnumerable<Category>> GetAllForUserAsync(int userId);
    /// <summary>Looks up a name within the scope visible to a user (system + their own).</summary>
    Task<Category?> GetByNameForUserAsync(string name, int userId);
}
