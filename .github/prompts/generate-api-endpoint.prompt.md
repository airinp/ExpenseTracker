---
title: Generate API Endpoint
description: Generate complete CRUD API endpoint with controller, service, repository, and DTOs
variables:
  - name: entity_name
    description: Name of the entity (e.g., Budget, Goal, Report)
    required: true
  - name: operations
    description: Operations to include (CRUD, Read-Only, Custom)
    required: false
    default: CRUD
---

# Generate API Endpoint for {{ entity_name }}

Generate a complete API endpoint for **{{ entity_name }}** with {{ operations || "CRUD" }} operations.

## Requirements

Create the following files following ExpenseTracker patterns:

### 1. Model (ExpenseTracker.Api/Models/{{ entity_name }}.cs)

```csharp
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ExpenseTracker.Api.Models;

public class {{ entity_name }}
{
    [Key]
    public int Id { get; set; }
    
    // Add entity-specific properties here
    
    [Required]
    public int UserId { get; set; }
    
    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}
```

### 2. DTOs (ExpenseTracker.Api/DTOs/)

Create appropriate DTOs:
- `Create{{ entity_name }}Dto.cs` - For POST requests (no Id, CreatedAt, etc.)
- `Update{{ entity_name }}Dto.cs` - For PUT requests (no UserId, CreatedAt, etc.)
- `{{ entity_name }}ResponseDto.cs` - For responses (optional, if transformation needed)

Example:
```csharp
using System.ComponentModel.DataAnnotations;

namespace ExpenseTracker.Api.DTOs;

public class Create{{ entity_name }}Dto
{
    [Required(ErrorMessage = "Property is required")]
    // Add validated properties
}
```

### 3. Repository Interface (ExpenseTracker.Api/Repositories/Interfaces/I{{ entity_name }}Repository.cs)

```csharp
using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Repositories.Interfaces;

public interface I{{ entity_name }}Repository : IRepository<{{ entity_name }}>
{
    Task<IEnumerable<{{ entity_name }}>> GetAllByUserAsync(int userId);
    Task<{{ entity_name }}?> GetByIdAndUserAsync(int id, int userId);
    // Add custom query methods here
}
```

### 4. Repository Implementation (ExpenseTracker.Api/Repositories/{{ entity_name }}Repository.cs)

```csharp
using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;

namespace ExpenseTracker.Api.Repositories;

public class {{ entity_name }}Repository : Repository<{{ entity_name }}>, I{{ entity_name }}Repository
{
    public {{ entity_name }}Repository(AppDbContext context) : base(context) { }

    public async Task<IEnumerable<{{ entity_name }}>> GetAllByUserAsync(int userId)
    {
        return await _context.{{ entity_name }}s
            .Where(x => x.UserId == userId && !x.IsDeleted)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
    }

    public async Task<{{ entity_name }}?> GetByIdAndUserAsync(int id, int userId)
    {
        return await _context.{{ entity_name }}s
            .FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId && !x.IsDeleted);
    }
}
```

### 5. Service Interface (ExpenseTracker.Api/Services/Interfaces/I{{ entity_name }}Service.cs)

```csharp
using ExpenseTracker.Api.Models;

namespace ExpenseTracker.Api.Services.Interfaces;

public interface I{{ entity_name }}Service
{
    Task<IEnumerable<{{ entity_name }}>> GetAllByUserAsync(int userId);
    Task<{{ entity_name }}?> GetByIdAndUserAsync(int id, int userId);
    Task<{{ entity_name }}> CreateAsync({{ entity_name }} entity);
    Task<{{ entity_name }}?> UpdateAsync(int id, int userId, {{ entity_name }} entity);
    Task<bool> DeleteAsync(int id, int userId);
}
```

### 6. Service Implementation (ExpenseTracker.Api/Services/{{ entity_name }}Service.cs)

```csharp
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Services;

public class {{ entity_name }}Service : I{{ entity_name }}Service
{
    private readonly I{{ entity_name }}Repository _repository;

    public {{ entity_name }}Service(I{{ entity_name }}Repository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<{{ entity_name }}>> GetAllByUserAsync(int userId)
    {
        return await _repository.GetAllByUserAsync(userId);
    }

    public async Task<{{ entity_name }}?> GetByIdAndUserAsync(int id, int userId)
    {
        return await _repository.GetByIdAndUserAsync(id, userId);
    }

    public async Task<{{ entity_name }}> CreateAsync({{ entity_name }} entity)
    {
        entity.CreatedAt = DateTime.UtcNow;
        return await _repository.AddAsync(entity);
    }

    public async Task<{{ entity_name }}?> UpdateAsync(int id, int userId, {{ entity_name }} entity)
    {
        var existing = await _repository.GetByIdAndUserAsync(id, userId);
        if (existing == null) return null;

        // Update properties
        existing.UpdatedAt = DateTime.UtcNow;
        await _repository.UpdateAsync(existing);
        return existing;
    }

    public async Task<bool> DeleteAsync(int id, int userId)
    {
        var entity = await _repository.GetByIdAndUserAsync(id, userId);
        if (entity == null) return false;

        entity.IsDeleted = true;
        entity.UpdatedAt = DateTime.UtcNow;
        await _repository.UpdateAsync(entity);
        return true;
    }
}
```

### 7. Controller (ExpenseTracker.Api/Controllers/{{ entity_name }}sController.cs)

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ExpenseTracker.Api.DTOs;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class {{ entity_name }}sController : ApiControllerBase
{
    private readonly I{{ entity_name }}Service _service;

    public {{ entity_name }}sController(I{{ entity_name }}Service service)
    {
        _service = service;
    }

    [HttpGet]
    public Task<ActionResult<ApiResponse<IEnumerable<{{ entity_name }}>>>> GetAll()
        => ExecuteAsync<ApiResponse<IEnumerable<{{ entity_name }}>>>(async () =>
        {
            var items = await _service.GetAllByUserAsync(GetCurrentUserId());
            return Ok(ApiResponse<IEnumerable<{{ entity_name }}>>.SuccessResponse(
                items, "{{ entity_name }}s retrieved successfully"));
        });

    [HttpGet("{id}")]
    public Task<ActionResult<ApiResponse<{{ entity_name }}>>>> GetById(int id)
        => ExecuteAsync<ApiResponse<{{ entity_name }}>>(async () =>
        {
            var item = await _service.GetByIdAndUserAsync(id, GetCurrentUserId());
            if (item == null)
                return NotFound(ApiResponse<{{ entity_name }}>.ErrorResponse("{{ entity_name }} not found"));

            return Ok(ApiResponse<{{ entity_name }}>.SuccessResponse(item));
        });

    [HttpPost]
    public Task<ActionResult<ApiResponse<{{ entity_name }}>>>> Create([FromBody] Create{{ entity_name }}Dto dto)
        => ExecuteAsync<ApiResponse<{{ entity_name }}>>(async () =>
        {
            var entity = new {{ entity_name }}
            {
                UserId = GetCurrentUserId(),
                // Map DTO properties
            };

            var created = await _service.CreateAsync(entity);
            return CreatedAtAction(nameof(GetById), new { id = created.Id },
                ApiResponse<{{ entity_name }}>.SuccessResponse(created, "{{ entity_name }} created successfully"));
        });

    [HttpPut("{id}")]
    public Task<ActionResult<ApiResponse<{{ entity_name }}>>>> Update(int id, [FromBody] Update{{ entity_name }}Dto dto)
        => ExecuteAsync<ApiResponse<{{ entity_name }}>>(async () =>
        {
            var entity = new {{ entity_name }}
            {
                // Map DTO properties
            };

            var updated = await _service.UpdateAsync(id, GetCurrentUserId(), entity);
            if (updated == null)
                return NotFound(ApiResponse<{{ entity_name }}>.ErrorResponse("{{ entity_name }} not found"));

            return Ok(ApiResponse<{{ entity_name }}>.SuccessResponse(updated, "{{ entity_name }} updated successfully"));
        });

    [HttpDelete("{id}")]
    public Task<ActionResult<ApiResponse<object>>>> Delete(int id)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var deleted = await _service.DeleteAsync(id, GetCurrentUserId());
            if (!deleted)
                return NotFound(ApiResponse<object>.ErrorResponse("{{ entity_name }} not found"));

            return Ok(ApiResponse<object>.SuccessResponse(null, "{{ entity_name }} deleted successfully"));
        });
}
```

### 8. Register in Program.cs

Add to dependency injection:
```csharp
builder.Services.AddScoped<I{{ entity_name }}Repository, {{ entity_name }}Repository>();
builder.Services.AddScoped<I{{ entity_name }}Service, {{ entity_name }}Service>();
```

### 9. Add DbSet to AppDbContext

```csharp
public DbSet<{{ entity_name }}> {{ entity_name }}s { get; set; }
```

### 10. Create EF Migration

After creating all files, run:
```bash
dotnet ef migrations add Add{{ entity_name }}s --project ExpenseTracker.Api
dotnet ef database update --project ExpenseTracker.Api
```

## Additional Considerations

- **Validation**: Add appropriate `[Required]`, `[Range]`, `[StringLength]` attributes to DTOs
- **Relationships**: If entity has foreign keys, include navigation properties and use `.Include()`
- **Business Logic**: Add domain-specific methods to service if needed
- **Authorization**: Ensure all endpoints are protected and filter by user
- **Testing**: Generate unit tests using the "Generate Unit Tests" prompt

## Output

Generate all necessary files with complete implementations, following the project's established patterns and conventions.
