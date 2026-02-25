using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ApiControllerBase
{
    private readonly ICategoryService _service;

    public CategoriesController(ICategoryService service) => _service = service;

    [HttpGet]
    public Task<ActionResult<ApiResponse<IEnumerable<object>>>> GetAll()
        => ExecuteAsync<ApiResponse<IEnumerable<object>>>(async () =>
        {
            var categories = await _service.GetAllForUserAsync(GetCurrentUserId());
            return Ok(ApiResponse<IEnumerable<object>>.SuccessResponse(
                categories.Cast<object>().ToList(),
                "Categories retrieved successfully"));
        });

    [HttpPost]
    public Task<ActionResult<ApiResponse<object>>> Create([FromBody] Category createDto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var userId   = GetCurrentUserId();
            var existing = await _service.GetByNameForUserAsync(createDto.Name, userId);
            if (existing != null)
                return Conflict(ApiResponse<object>.FailureResponse(
                    $"A category named '{createDto.Name}' already exists."));

            createDto.UserId   = userId;
            createDto.IsSystem = false;
            var category = await _service.CreateAsync(createDto);
            return Ok(ApiResponse<object>.SuccessResponse(category, "Category created successfully"));
        });

    [HttpPut("{id}")]
    public Task<ActionResult<ApiResponse<object>>> Update(int id, [FromBody] Category updateDto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var userId   = GetCurrentUserId();
            var existing = await _service.GetByIdAsync(id);
            if (existing == null || existing.IsSystem || existing.UserId != userId)
                return existing?.IsSystem == true
                    ? Forbid()
                    : NotFound(ApiResponse<object>.FailureResponse("Category not found"));

            var duplicate = await _service.GetByNameForUserAsync(updateDto.Name, userId);
            if (duplicate != null && duplicate.Id != id)
                return Conflict(ApiResponse<object>.FailureResponse(
                    $"A category named '{updateDto.Name}' already exists."));

            existing.Name         = updateDto.Name;
            existing.Description  = updateDto.Description;
            existing.Icon         = updateDto.Icon;
            existing.CategoryType = updateDto.CategoryType;
            existing.UpdatedAt    = DateTime.UtcNow;

            var result = await _service.UpdateAsync(existing);
            return Ok(ApiResponse<object>.SuccessResponse(result, "Category updated successfully"));
        });

    [HttpDelete("{id}")]
    public Task<ActionResult<ApiResponse<bool>>> Delete(int id)
        => ExecuteAsync<ApiResponse<bool>>(async () =>
        {
            var userId   = GetCurrentUserId();
            var existing = await _service.GetByIdAsync(id);
            if (existing == null || existing.IsSystem || existing.UserId != userId)
                return existing?.IsSystem == true
                    ? Forbid()
                    : NotFound(ApiResponse<bool>.FailureResponse("Category not found"));

            var result = await _service.DeleteAsync(id);
            if (!result)
                return NotFound(ApiResponse<bool>.FailureResponse("Category not found"));

            return Ok(ApiResponse<bool>.SuccessResponse(true, "Category deleted successfully"));
        });
}
