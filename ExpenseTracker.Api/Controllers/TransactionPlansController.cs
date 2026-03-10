using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ExpenseTracker.Api.DTOs;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Controllers;

/// <summary>Manages monthly budget plans per expense category for the authenticated user.</summary>
[Authorize]
[ApiController]
[Route("api/transaction-plans")]
public class TransactionPlansController : ApiControllerBase
{
    private readonly ITransactionPlanService _service;

    public TransactionPlansController(ITransactionPlanService service)
    {
        _service = service;
    }

    /// <summary>Returns all plans for the current user, optionally filtered by month.</summary>
    [HttpGet]
    public Task<ActionResult<ApiResponse<IEnumerable<TransactionPlan>>>> GetAll(
        [FromQuery] string? yearMonth = null)
        => ExecuteAsync<ApiResponse<IEnumerable<TransactionPlan>>>(async () =>
        {
            var userId = GetCurrentUserId();

            IEnumerable<TransactionPlan> plans = string.IsNullOrWhiteSpace(yearMonth)
                ? await _service.GetAllByUserAsync(userId)
                : await _service.GetByUserAndMonthAsync(userId, yearMonth);

            return Ok(ApiResponse<IEnumerable<TransactionPlan>>.SuccessResponse(
                plans, "Transaction plans retrieved successfully"));
        });

    /// <summary>Returns a single plan by ID.</summary>
    [HttpGet("{id:int}")]
    public Task<ActionResult<ApiResponse<TransactionPlan>>> GetById(int id)
        => ExecuteAsync<ApiResponse<TransactionPlan>>(async () =>
        {
            var plan = await _service.GetByIdAndUserAsync(id, GetCurrentUserId());
            if (plan is null)
                return NotFound(ApiResponse<TransactionPlan>.ErrorResponse("Transaction plan not found"));

            return Ok(ApiResponse<TransactionPlan>.SuccessResponse(plan));
        });

    /// <summary>Creates a new monthly budget plan.</summary>
    [HttpPost]
    public Task<ActionResult<ApiResponse<TransactionPlan>>> Create(
        [FromBody] CreateTransactionPlanDto dto)
        => ExecuteAsync<ApiResponse<TransactionPlan>>(async () =>
        {
            var plan = new TransactionPlan
            {
                UserId     = GetCurrentUserId(),
                YearMonth  = dto.YearMonth,
                Amount     = dto.Amount,
                Note       = dto.Note,
                CategoryId = dto.CategoryId,
            };

            var created = await _service.CreateAsync(plan);
            return CreatedAtAction(
                nameof(GetById),
                new { id = created.Id },
                ApiResponse<TransactionPlan>.SuccessResponse(
                    created, "Transaction plan created successfully"));
        });

    /// <summary>Updates amount, note, or category of an existing plan.</summary>
    [HttpPut("{id:int}")]
    public Task<ActionResult<ApiResponse<TransactionPlan>>> Update(
        int id, [FromBody] UpdateTransactionPlanDto dto)
        => ExecuteAsync<ApiResponse<TransactionPlan>>(async () =>
        {
            var patch = new TransactionPlan
            {
                Amount     = dto.Amount,
                Note       = dto.Note,
                CategoryId = dto.CategoryId,
            };

            var updated = await _service.UpdateAsync(id, GetCurrentUserId(), patch);
            if (updated is null)
                return NotFound(ApiResponse<TransactionPlan>.ErrorResponse("Transaction plan not found"));

            return Ok(ApiResponse<TransactionPlan>.SuccessResponse(
                updated, "Transaction plan updated successfully"));
        });

    /// <summary>Soft-deletes a plan.</summary>
    [HttpDelete("{id:int}")]
    public Task<ActionResult<ApiResponse<object>>> Delete(int id)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var deleted = await _service.DeleteAsync(id, GetCurrentUserId());
            if (!deleted)
                return NotFound(ApiResponse<object>.ErrorResponse("Transaction plan not found"));

            return Ok(ApiResponse<object>.SuccessResponse(new object(), "Transaction plan deleted successfully"));
        });
}
