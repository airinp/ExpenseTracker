namespace ExpenseTracker.Api.Models;

/// <summary>
/// Canonical names for the built-in transaction types stored in the database.
/// Use these constants instead of magic strings whenever querying or comparing
/// transaction type names.
/// </summary>
public static class TransactionTypeNames
{
    public const string Income   = "Income";
    public const string Expense  = "Expense";
    public const string Transfer = "Transfer";
}
