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
            var existing = await _service.GetByIdAsync(id);
            if (existing == null)
                return NotFound(ApiResponse<object>.FailureResponse("Transaction not found"));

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
            var existing = await _service.GetByIdAsync(id);
            if (existing == null)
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
}
