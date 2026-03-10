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
public class TransactionsController : ApiControllerBase
{
    private readonly ITransactionService _service;
    private readonly IBankAccountService _accountService;

    public TransactionsController(ITransactionService service, IBankAccountService accountService)
    {
        _service        = service;
        _accountService = accountService;
    }

    [HttpGet]
    public Task<ActionResult<ApiResponse<IEnumerable<object>>>> GetAll()
        => ExecuteAsync<ApiResponse<IEnumerable<object>>>(async () =>
        {
            var transactions = await _service.GetAllByUserAsync(GetCurrentUserId());
            return Ok(ApiResponse<IEnumerable<object>>.SuccessResponse(
                transactions.Cast<object>().ToList(),
                "Transactions retrieved successfully"));
        });

    [HttpPost]
    public Task<ActionResult<ApiResponse<object>>> Create([FromBody] CreateTransactionDto createDto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var userId = GetCurrentUserId();
            
            // Verify bank account ownership if provided
            if (createDto.BankAccountId.HasValue)
            {
                var account = await _accountService.GetByIdAsync(createDto.BankAccountId.Value);
                if (account == null || account.UserId != userId)
                    return NotFound(ApiResponse<object>.FailureResponse("Bank account not found"));
            }
            
            var transaction = new Transaction
            {
                Description       = createDto.Description,
                Amount            = createDto.Amount,
                TransactionDate   = createDto.TransactionDate,
                CategoryId        = createDto.CategoryId,
                TransactionTypeId = createDto.TransactionTypeId,
                BankAccountId     = createDto.BankAccountId,
            };
            var result = await _service.CreateAsync(transaction);

            if (createDto.BankAccountId.HasValue)
                await _accountService.AdjustBalanceAsync(createDto.BankAccountId.Value, createDto.Amount);

            return Ok(ApiResponse<object>.SuccessResponse(result, "Transaction created successfully"));
        });

    [HttpPut("{id}")]
    public Task<ActionResult<ApiResponse<object>>> Update(int id, [FromBody] UpdateTransactionDto updateDto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var userId = GetCurrentUserId();
            var existing = await _service.GetByIdAsync(id);
            
            if (existing == null)
                return NotFound(ApiResponse<object>.FailureResponse("Transaction not found"));
            
            var userAccountIds = (await _accountService.GetAllByUserAsync(userId, includeDeleted: true))
                .Select(a => a.Id).ToHashSet();

            if (!UserOwnsTransaction(existing, userAccountIds))
                return NotFound(ApiResponse<object>.FailureResponse("Transaction not found"));

            // Verify ownership of new accounts if being updated
            if (updateDto.BankAccountId.HasValue && !userAccountIds.Contains(updateDto.BankAccountId.Value))
                return NotFound(ApiResponse<object>.FailureResponse("Bank account not found"));
            if (updateDto.AccountFromId.HasValue && !userAccountIds.Contains(updateDto.AccountFromId.Value))
                return NotFound(ApiResponse<object>.FailureResponse("Source account not found"));
            if (updateDto.AccountToId.HasValue && !userAccountIds.Contains(updateDto.AccountToId.Value))
                return NotFound(ApiResponse<object>.FailureResponse("Destination account not found"));

            // Reverse old balance effect
            if (existing.AccountFromId.HasValue)
            {
                await _accountService.AdjustBalanceAsync(existing.AccountFromId.Value, existing.Amount);
                if (existing.AccountToId.HasValue)
                    await _accountService.AdjustBalanceAsync(existing.AccountToId.Value, -(existing.AmountTo ?? existing.Amount));
            }
            else if (existing.BankAccountId.HasValue)
            {
                await _accountService.AdjustBalanceAsync(existing.BankAccountId.Value, -existing.Amount);
            }

            existing.Description       = updateDto.Description;
            existing.Amount            = updateDto.Amount;
            existing.TransactionDate   = updateDto.TransactionDate;
            existing.CategoryId        = updateDto.CategoryId;
            existing.TransactionTypeId = updateDto.TransactionTypeId;
            existing.BankAccountId     = updateDto.BankAccountId;
            existing.AccountFromId     = updateDto.AccountFromId;
            existing.AccountToId       = updateDto.AccountToId;
            existing.AmountTo          = updateDto.AmountTo;

            var result = await _service.UpdateAsync(existing);

            // Apply new balance effect
            if (updateDto.AccountFromId.HasValue)
            {
                await _accountService.AdjustBalanceAsync(updateDto.AccountFromId.Value, -updateDto.Amount);
                if (updateDto.AccountToId.HasValue)
                    await _accountService.AdjustBalanceAsync(updateDto.AccountToId.Value, updateDto.AmountTo ?? updateDto.Amount);
            }
            else if (updateDto.BankAccountId.HasValue)
            {
                await _accountService.AdjustBalanceAsync(updateDto.BankAccountId.Value, updateDto.Amount);
            }

            return Ok(ApiResponse<object>.SuccessResponse(result, "Transaction updated successfully"));
        });

    [HttpDelete("{id}")]
    public Task<ActionResult<ApiResponse<bool>>> Delete(int id)
        => ExecuteAsync<ApiResponse<bool>>(async () =>
        {
            var userId = GetCurrentUserId();
            var existing = await _service.GetByIdAsync(id);
            
            if (existing == null)
                return NotFound(ApiResponse<bool>.FailureResponse("Transaction not found"));
            
            var userAccountIds = (await _accountService.GetAllByUserAsync(userId, includeDeleted: true))
                .Select(a => a.Id).ToHashSet();

            if (!UserOwnsTransaction(existing, userAccountIds))
                return NotFound(ApiResponse<bool>.FailureResponse("Transaction not found"));

            // Reverse balance effect before deleting
            if (existing.AccountFromId.HasValue)
            {
                await _accountService.AdjustBalanceAsync(existing.AccountFromId.Value, existing.Amount);
                if (existing.AccountToId.HasValue)
                    await _accountService.AdjustBalanceAsync(existing.AccountToId.Value, -(existing.AmountTo ?? existing.Amount));
            }
            else if (existing.BankAccountId.HasValue)
            {
                await _accountService.AdjustBalanceAsync(existing.BankAccountId.Value, -existing.Amount);
            }

            await _service.DeleteAsync(id);
            return Ok(ApiResponse<bool>.SuccessResponse(true, "Transaction deleted successfully"));
        });

    [HttpPost("transfer")]
    public Task<ActionResult<ApiResponse<object>>> CreateTransfer([FromBody] TransferDto dto)
        => ExecuteAsync<ApiResponse<object>>(async () =>
        {
            var userId = GetCurrentUserId();
            
            // Verify both accounts belong to the user
            var accountFrom = await _accountService.GetByIdAsync(dto.AccountFromId);
            var accountTo = await _accountService.GetByIdAsync(dto.AccountToId);
            
            if (accountFrom == null || accountFrom.UserId != userId)
                return NotFound(ApiResponse<object>.FailureResponse("Source account not found"));
            
            if (accountTo == null || accountTo.UserId != userId)
                return NotFound(ApiResponse<object>.FailureResponse("Destination account not found"));
            
            var amountFrom = Math.Abs(dto.Amount);
            var amountTo   = dto.AmountTo ?? amountFrom;

            var transfer = new Transaction
            {
                Description       = dto.Description,
                Amount            = amountFrom,
                TransactionDate   = dto.TransactionDate,
                CategoryId        = dto.CategoryId,
                TransactionTypeId = dto.TransactionTypeId,
                BankAccountId     = null,
                AccountFromId     = dto.AccountFromId,
                AccountToId       = dto.AccountToId,
                AmountTo          = dto.AmountTo,
            };

            var result = await _service.CreateAsync(transfer);

            await _accountService.AdjustBalanceAsync(dto.AccountFromId, -amountFrom);
            await _accountService.AdjustBalanceAsync(dto.AccountToId,    amountTo);

            return Ok(ApiResponse<object>.SuccessResponse(result, "Transfer created successfully"));
        });

    private static bool UserOwnsTransaction(Transaction existing, HashSet<int> userAccountIds)
        => (existing.BankAccountId.HasValue && userAccountIds.Contains(existing.BankAccountId.Value))
        || (existing.AccountFromId.HasValue && userAccountIds.Contains(existing.AccountFromId.Value))
        || (existing.AccountToId.HasValue   && userAccountIds.Contains(existing.AccountToId.Value));
}
