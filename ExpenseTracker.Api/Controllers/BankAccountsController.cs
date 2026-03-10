using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/bank-accounts")]
public class BankAccountsController : ApiControllerBase
{
    private readonly IBankAccountService     _service;
    private readonly ITransactionService     _transactionService;
    private readonly ITransactionTypeService _transactionTypeService;

    public BankAccountsController(
        IBankAccountService service,
        ITransactionService transactionService,
        ITransactionTypeService transactionTypeService)
    {
        _service                = service;
        _transactionService     = transactionService;
        _transactionTypeService = transactionTypeService;
    }

    [HttpGet]
    public Task<ActionResult<ApiResponse<IEnumerable<object>>>> GetAll([FromQuery] bool includeDeleted = false)
        => ExecuteAsync<ApiResponse<IEnumerable<object>>>(async () =>
        {
            var accounts = await _service.GetAllByUserAsync(GetCurrentUserId(), includeDeleted);
            return Ok(ApiResponse<IEnumerable<object>>.SuccessResponse(
                accounts.Cast<object>().ToList(),
                "Bank accounts retrieved successfully"));
        });

    [HttpPost]
    public Task<ActionResult<ApiResponse<object>>> Create([FromBody] BankAccount createDto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            createDto.UserId = GetCurrentUserId();
            var account = await _service.CreateAsync(createDto);
            return Ok(ApiResponse<object>.SuccessResponse(account, "Bank account created successfully"));
        });

    [HttpPut("{id}")]
    public Task<ActionResult<ApiResponse<object>>> Update(int id, [FromBody] BankAccount updateDto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var existing = await _service.GetByIdAsync(id);
            if (existing == null || existing.UserId != GetCurrentUserId())
                return NotFound(ApiResponse<object>.FailureResponse("Bank account not found"));

            var oldBalance = existing.Balance;

            existing.Name        = updateDto.Name;
            existing.Type        = updateDto.Type;
            existing.Currency    = updateDto.Currency;
            existing.Balance     = updateDto.Balance;
            existing.Color       = updateDto.Color;
            existing.Icon        = updateDto.Icon;
            existing.Description = updateDto.Description;
            existing.CardNumber  = updateDto.CardNumber;
            existing.UpdatedAt   = DateTime.UtcNow;

            var newBalance = existing.Balance;
            var account = await _service.UpdateAsync(existing);

            if (oldBalance != newBalance)
            {
                var types    = await _transactionTypeService.GetAllAsync();
                var diff     = newBalance - oldBalance;
                var typeName = diff > 0 ? TransactionTypeNames.Income : TransactionTypeNames.Expense;
                var transactionType = types.FirstOrDefault(t => t.Name == typeName)
                                   ?? types.FirstOrDefault();

                if (transactionType != null)
                {
                    await _transactionService.CreateAsync(new Transaction
                    {
                        Description       = "Correction",
                        Amount            = diff,
                        TransactionDate   = DateTime.UtcNow,
                        TransactionTypeId = transactionType.Id,
                        BankAccountId     = id,
                    });
                }
            }

            return Ok(ApiResponse<object>.SuccessResponse(account, "Bank account updated successfully"));
        });

    [HttpDelete("{id}")]
    public Task<ActionResult<ApiResponse<bool>>> Delete(int id)
        => ExecuteAsync<ApiResponse<bool>>(async () =>
        {
            var userId = GetCurrentUserId();
            var account = await _service.GetByIdAsync(id);
            
            if (account == null || account.UserId != userId)
                return NotFound(ApiResponse<bool>.FailureResponse("Bank account not found"));
            
            var result = await _service.DeleteAsync(id);
            if (!result)
                return NotFound(ApiResponse<bool>.FailureResponse("Bank account not found"));

            return Ok(ApiResponse<bool>.SuccessResponse(true, "Bank account deleted successfully"));
        });

    [HttpGet("deleted")]
    public Task<ActionResult<ApiResponse<IEnumerable<object>>>> GetDeleted()
        => ExecuteAsync<ApiResponse<IEnumerable<object>>>(async () =>
        {
            var accounts = await _service.GetAllDeletedByUserAsync(GetCurrentUserId());
            return Ok(ApiResponse<IEnumerable<object>>.SuccessResponse(
                accounts.Cast<object>().ToList(), "Deleted bank accounts retrieved successfully"));
        });

    [HttpPost("{id}/restore")]
    public Task<ActionResult<ApiResponse<bool>>> Restore(int id)
        => ExecuteAsync<ApiResponse<bool>>(async () =>
        {
            var userId = GetCurrentUserId();
            var account = await _service.GetByIdAsync(id);
            
            if (account == null || account.UserId != userId)
                return NotFound(ApiResponse<bool>.FailureResponse("Bank account not found or not deleted"));
            
            var result = await _service.RestoreAsync(id);
            if (!result)
                return NotFound(ApiResponse<bool>.FailureResponse("Bank account not found or not deleted"));

            return Ok(ApiResponse<bool>.SuccessResponse(true, "Bank account restored successfully"));
        });
}
