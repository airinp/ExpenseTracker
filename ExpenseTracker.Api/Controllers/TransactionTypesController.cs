using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ExpenseTracker.Api.Models.Common;
using ExpenseTracker.Api.Services.Interfaces;

namespace ExpenseTracker.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/transaction-types")]
public class TransactionTypesController : ApiControllerBase
{
    private readonly ITransactionTypeService _service;

    public TransactionTypesController(ITransactionTypeService service) => _service = service;

    [HttpGet]
    public Task<ActionResult<ApiResponse<IEnumerable<object>>>> GetAll()
        => ExecuteAsync<ApiResponse<IEnumerable<object>>>(async () =>
        {
            var types = await _service.GetAllAsync();
            return Ok(ApiResponse<IEnumerable<object>>.SuccessResponse(
                types.Cast<object>().ToList(),
                "Transaction types retrieved successfully"));
        });
}
