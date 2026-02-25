using Microsoft.EntityFrameworkCore;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Models;
using ExpenseTracker.Api.Repositories.Interfaces;

namespace ExpenseTracker.Api.Repositories;

public class TransactionTypeRepository : Repository<TransactionType>, ITransactionTypeRepository
{
    public TransactionTypeRepository(AppDbContext context) : base(context)
    {
    }
}
