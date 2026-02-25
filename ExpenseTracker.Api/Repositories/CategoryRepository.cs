using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;

namespace ExpenseTracker.Api.Repositories;

public class CategoryRepository : Repository<Category>, ICategoryRepository
{
    private readonly AppDbContext _context;

    public CategoryRepository(AppDbContext context) : base(context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Category>> GetAllForUserAsync(int userId)
    {
        return await _context.Categories
            .Where(c => c.IsSystem || c.UserId == userId)
            .OrderBy(c => c.IsSystem ? 0 : 1)
            .ThenBy(c => c.Name)
            .ToListAsync();
    }

    public async Task<Category?> GetByNameForUserAsync(string name, int userId)
    {
        return await _context.Categories
            .FirstOrDefaultAsync(c =>
                c.Name == name &&
                (c.IsSystem || c.UserId == userId));
    }
}
