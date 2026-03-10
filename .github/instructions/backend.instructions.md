# Backend Development Instructions

These instructions apply to all C# code in the ExpenseTracker.Api project.

## File Path Scope
This applies to files matching: `ExpenseTracker.Api/**/*.cs`

## C# Coding Standards

### Naming Conventions (Strict)
- **Classes, Interfaces, Methods, Properties**: PascalCase
  - `TransactionService`, `IRepository`, `GetByIdAsync`, `CreatedAt`
- **Interfaces**: Prefix with 'I'
  - `ITransactionService`, `IRepository<T>`
- **Parameters, Local Variables**: camelCase
  - `userId`, `transactionDate`, `accountBalance`
- **Private Fields**: Prefix with underscore + camelCase
  - `_repository`, `_context`, `_logger`
- **Constants**: UPPER_CASE or PascalCase
  - `MAX_PAGE_SIZE`, `DefaultPageSize`
- **Async Methods**: Always suffix with "Async"
  - `GetAllAsync`, `CreateAsync`, `UpdateAsync`

### Controller Standards

**Always inherit from `ApiControllerBase`**:
```csharp
[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ResourcesController : ApiControllerBase
{
    private readonly IResourceService _service;
    
    public ResourcesController(IResourceService service)
    {
        _service = service;
    }
}
```

**Use ExecuteAsync helper for all actions**:
```csharp
[HttpGet]
public Task<ActionResult<ApiResponse<IEnumerable<Resource>>>> GetAll()
    => ExecuteAsync<ApiResponse<IEnumerable<Resource>>>(async () =>
    {
        var items = await _service.GetAllByUserAsync(GetCurrentUserId());
        return Ok(ApiResponse<IEnumerable<Resource>>.SuccessResponse(
            items, "Resources retrieved successfully"));
    });
```

**Authorization requirements**:
- All controllers MUST have `[Authorize]` attribute (except AuthController)
- All data access MUST filter by `GetCurrentUserId()`
- Never trust client-provided user IDs

**HTTP Methods and Status Codes**:
- `[HttpGet]` → 200 OK (success), 404 Not Found
- `[HttpPost]` → 201 Created (return CreatedAtAction), 400 Bad Request
- `[HttpPut]` → 200 OK, 404 Not Found
- `[HttpDelete]` → 200 OK, 404 Not Found

### Service Layer Standards

**Interface-first design**:
```csharp
public interface IResourceService
{
    Task<IEnumerable<Resource>> GetAllByUserAsync(int userId);
    Task<Resource?> GetByIdAndUserAsync(int id, int userId);
    Task<Resource> CreateAsync(Resource entity);
    Task<Resource?> UpdateAsync(int id, int userId, Resource entity);
    Task<bool> DeleteAsync(int id, int userId);
}
```

**Business logic belongs in services**:
- Validation beyond data annotations
- Complex calculations
- Cross-entity operations
- Transaction coordination

**Always set timestamps**:
```csharp
public async Task<Resource> CreateAsync(Resource entity)
{
    entity.CreatedAt = DateTime.UtcNow;
    return await _repository.AddAsync(entity);
}

public async Task<Resource?> UpdateAsync(int id, int userId, Resource entity)
{
    var existing = await _repository.GetByIdAndUserAsync(id, userId);
    if (existing == null) return null;
    
    // Update properties
    existing.UpdatedAt = DateTime.UtcNow;
    await _repository.UpdateAsync(existing);
    return existing;
}
```

### Repository Layer Standards

**Inherit from base Repository**:
```csharp
public class ResourceRepository : Repository<Resource>, IResourceRepository
{
    public ResourceRepository(AppDbContext context) : base(context) { }
}
```

**Always filter by UserId**:
```csharp
public async Task<IEnumerable<Resource>> GetAllByUserAsync(int userId)
{
    return await _context.Resources
        .Where(r => r.UserId == userId && !r.IsDeleted)
        .OrderByDescending(r => r.CreatedAt)
        .ToListAsync();
}

public async Task<Resource?> GetByIdAndUserAsync(int id, int userId)
{
    return await _context.Resources
        .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId && !r.IsDeleted);
}
```

**Use eager loading strategically**:
```csharp
// Include related entities when needed
return await _context.Transactions
    .Include(t => t.Category)
    .Include(t => t.BankAccount)
    .Where(t => t.UserId == userId)
    .ToListAsync();
```

**Avoid N+1 queries**:
- Use `.Include()` or `.ThenInclude()` for related data
- Consider projection with `Select()` for DTOs

### DTOs (Data Transfer Objects)

**Separate DTOs for different operations**:

**Create DTOs** (no Id, no audit fields):
```csharp
public class CreateResourceDto
{
    [Required(ErrorMessage = "Name is required")]
    [StringLength(200, ErrorMessage = "Name cannot exceed 200 characters")]
    public string Name { get; set; } = string.Empty;
    
    [Range(0.01, 999999999, ErrorMessage = "Amount must be positive")]
    public decimal Amount { get; set; }
}
```

**Update DTOs** (no UserId, no audit fields):
```csharp
public class UpdateResourceDto
{
    [Required]
    [StringLength(200)]
    public string Name { get; set; } = string.Empty;
    
    [Range(0.01, 999999999)]
    public decimal Amount { get; set; }
}
```

**Never return domain models directly from controllers** - use DTOs or the model with specific properties.

### Error Handling

**Let ErrorHandlingMiddleware catch exceptions**:
- Middleware logs and formats errors
- Controller actions throw exceptions for unexpected errors
- Return 404/400 explicitly for expected error conditions

```csharp
// Good - explicit 404 for business logic
if (resource == null)
    return NotFound(ApiResponse<Resource>.ErrorResponse("Resource not found"));

// Good - let middleware catch unexpected exceptions
var result = await _service.ProcessAsync(data);  // throws on failure
```

### Async/Await Best Practices

**Always use async for I/O operations**:
```csharp
// Database operations
var items = await _context.Resources.ToListAsync();
var item = await _context.Resources.FirstOrDefaultAsync(r => r.Id == id);

// HTTP calls
var response = await httpClient.GetAsync(url);

// File I/O
var content = await File.ReadAllTextAsync(path);
```

**Don't block async code**:
```csharp
// ❌ BAD - deadlock potential
var result = SomeAsyncMethod().Result;

// ✅ GOOD
var result = await SomeAsyncMethod();
```

### Entity Framework Core Patterns

**Use AsNoTracking for read-only queries**:
```csharp
return await _context.Resources
    .AsNoTracking()
    .Where(r => r.UserId == userId)
    .ToListAsync();
```

**Use transactions for multiple operations**:
```csharp
using var transaction = await _context.Database.BeginTransactionAsync();
try
{
    await _context.Accounts.AddAsync(account);
    await _context.SaveChangesAsync();
    
    await _context.Transactions.AddAsync(transaction);
    await _context.SaveChangesAsync();
    
    await transaction.CommitAsync();
}
catch
{
    await transaction.RollbackAsync();
    throw;
}
```

### Model Design

**Standard properties for all entities**:
```csharp
public class Resource
{
    [Key]
    public int Id { get; set; }
    
    // Entity properties
    
    [Required]
    public int UserId { get; set; }
    
    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}
```

**Foreign keys**:
```csharp
public int CategoryId { get; set; }

[ForeignKey(nameof(CategoryId))]
public Category? Category { get; set; }
```

### Dependency Injection Registration

**Register in Program.cs**:
```csharp
// Repositories - Scoped lifetime
builder.Services.AddScoped<IResourceRepository, ResourceRepository>();

// Services - Scoped lifetime
builder.Services.AddScoped<IResourceService, ResourceService>();
```

### Security Requirements

**Input Validation**:
- Use data annotations on DTOs
- Additional validation in services if needed
- Never trust client input

**Authentication/Authorization**:
- `[Authorize]` on all controllers except Auth
- `GetCurrentUserId()` for user context
- Filter all queries by UserId

**Sensitive Data**:
- Never log passwords or tokens
- Hash passwords with BCrypt or similar
- Don't expose internal IDs unnecessarily

### Logging

**Use ILogger**:
```csharp
private readonly ILogger<ResourceService> _logger;

public ResourceService(IResourceRepository repository, ILogger<ResourceService> logger)
{
    _repository = repository;
    _logger = logger;
}

// Log levels
_logger.LogDebug("Debug information");
_logger.LogInformation("General information");
_logger.LogWarning("Warning condition");
_logger.LogError(ex, "Error occurred processing request");
```

### XML Documentation

**Document public APIs**:
```csharp
/// <summary>
/// Retrieves all resources for the specified user.
/// </summary>
/// <param name="userId">The ID of the user.</param>
/// <returns>A collection of resources belonging to the user.</returns>
public async Task<IEnumerable<Resource>> GetAllByUserAsync(int userId)
{
    // Implementation
}
```

## Code Review Checklist (Backend)

Before submitting code, verify:
- [ ] All async methods end with "Async"
- [ ] All controllers inherit from ApiControllerBase
- [ ] All protected endpoints have [Authorize]
- [ ] All data queries filter by GetCurrentUserId()
- [ ] DTOs used for input/output (not domain models)
- [ ] Responses wrapped in ApiResponse<T>
- [ ] Proper HTTP status codes returned
- [ ] No hardcoded strings or magic numbers
- [ ] Entity Framework queries are optimized
- [ ] Unit tests added/updated
- [ ] XML documentation on public methods

## Migration Guidelines

**Create migrations with descriptive names**:
```bash
dotnet ef migrations add AddResourcesTable
dotnet ef migrations add AddResourceCategoryRelationship
```

**Always review generated migration**:
- Check column types
- Verify indexes
- Ensure foreign keys are correct
- Test rollback capability

## Performance Tips

- Use pagination for large datasets
- Add database indexes for frequently queried columns
- Use `.Select()` for projection instead of loading full entities
- Avoid returning large object graphs
- Use caching for static/reference data
- Profile queries with SQL Server Profiler if slow
