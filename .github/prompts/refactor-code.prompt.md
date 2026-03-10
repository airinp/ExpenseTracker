---
title: Refactor Code
description: Analyze and refactor code for better maintainability, performance, and readability
variables:
  - name: file_paths
    description: Comma-separated list of files to refactor
    required: false
  - name: focus_area
    description: Specific area to focus on (performance, readability, testing, security)
    required: false
---

# Code Refactoring Analysis{{ file_paths ? " - " + file_paths : "" }}

Analyze the code and provide refactoring recommendations{{ focus_area ? " with focus on **" + focus_area + "**" : "" }}.

## Refactoring Objectives

### 1. Code Quality
- Remove code duplication (DRY principle)
- Improve naming clarity
- Simplify complex logic
- Follow single responsibility principle
- Consistent code style

### 2. Maintainability
- Reduce coupling between components
- Increase cohesion within modules
- Extract reusable utilities
- Improve code documentation
- Better error handling

### 3. Performance
- Optimize database queries
- Reduce unnecessary re-renders (React)
- Implement caching where appropriate
- Remove N+1 query problems
- Optimize loops and iterations

### 4. Testability
- Make code easier to unit test
- Reduce dependencies
- Extract pure functions
- Improve mock-ability

### 5. Security
- Validate input properly
- Fix authorization issues
- Remove security vulnerabilities
- Sanitize user data

## Analysis Steps

### Step 1: Code Smells Detection

Identify common anti-patterns:

**Backend (C#)**:
- [ ] Large classes (>300 lines)
- [ ] Long methods (>50 lines)
- [ ] Duplicate code
- [ ] Magic numbers/strings
- [ ] Deep nesting (>3 levels)
- [ ] Too many parameters (>4)
- [ ] Inappropriate intimacy (tight coupling)
- [ ] Feature envy (method uses data from another class excessively)
- [ ] Shotgun surgery (small change requires many file edits)
- [ ] God classes (doing too much)
- [ ] Missing error handling
- [ ] Synchronous I/O operations

**Frontend (React/JavaScript)**:
- [ ] Large components (>300 lines)
- [ ] Props drilling (>2-3 levels)
- [ ] Duplicate logic across components
- [ ] Missing error boundaries
- [ ] Unnecessary re-renders
- [ ] useEffect with missing dependencies
- [ ] Inline function definitions in JSX
- [ ] No loading/error states
- [ ] Direct API calls in components
- [ ] Mutating state directly

### Step 2: Suggested Refactorings

For each issue found, provide:
1. **Current Code**: Show the problematic code
2. **Issue**: Explain what's wrong and why
3. **Refactored Code**: Provide improved version
4. **Benefits**: Explain improvements
5. **Trade-offs**: Note any downsides

## Refactoring Patterns

### Extract Method
**When**: Function is too long or does multiple things

**Before**:
```csharp
public async Task<Transaction> CreateAsync(CreateTransactionDto dto)
{
    // Validation logic (10 lines)
    
    // Mapping logic (15 lines)
    
    // Database logic (10 lines)
    
    // Notification logic (8 lines)
}
```

**After**:
```csharp
public async Task<Transaction> CreateAsync(CreateTransactionDto dto)
{
    ValidateTransaction(dto);
    var transaction = MapDtoToEntity(dto);
    var created = await SaveTransactionAsync(transaction);
    await NotifyUserAsync(created);
    return created;
}

private void ValidateTransaction(CreateTransactionDto dto) { /* ... */ }
private Transaction MapDtoToEntity(CreateTransactionDto dto) { /* ... */ }
private async Task<Transaction> SaveTransactionAsync(Transaction tx) { /* ... */ }
private async Task NotifyUserAsync(Transaction tx) { /* ... */ }
```

### Extract Variable
**When**: Complex expressions need clarification

**Before**:
```javascript
if (transaction.amount > 0 && transaction.typeId === 1 && !transaction.isDeleted && transaction.userId === currentUser.id) {
  // ...
}
```

**After**:
```javascript
const isValidIncome = transaction.amount > 0 
  && transaction.typeId === INCOME_TYPE_ID 
  && !transaction.isDeleted 
  && transaction.userId === currentUser.id;

if (isValidIncome) {
  // ...
}
```

### Extract Service/Utility
**When**: Logic is reused or doesn't belong in current class

**Before**:
```csharp
public class TransactionController : ApiControllerBase
{
    public async Task<ActionResult> GetReport()
    {
        // 50 lines of report generation logic
    }
}
```

**After**:
```csharp
public class TransactionController : ApiControllerBase
{
    private readonly IReportService _reportService;
    
    public async Task<ActionResult> GetReport()
    {
        var report = await _reportService.GenerateTransactionReportAsync(GetCurrentUserId());
        return Ok(report);
    }
}

public class ReportService : IReportService
{
    // Report generation logic properly separated
}
```

### Replace Magic Numbers/Strings
**Before**:
```csharp
if (transaction.TransactionTypeId == 3)
{
    // Handle transfer
}
```

**After**:
```csharp
private const int TRANSFER_TYPE_ID = 3;

if (transaction.TransactionTypeId == TRANSFER_TYPE_ID)
{
    // Handle transfer
}

// Better: Use enum
public enum TransactionType
{
    Income = 1,
    Expense = 2,
    Transfer = 3
}

if (transaction.TransactionTypeId == (int)TransactionType.Transfer)
{
    // Handle transfer
}
```

### Reduce Prop Drilling (React)
**Before**:
```javascript
<Parent>
  <Child userData={user} />
    <GrandChild userData={user} />
      <GreatGrandChild userData={user} />
```

**After**:
```javascript
// Use Context
const { user } = useAuth(); // Available at any level
```

### Extract Custom Hook (React)
**Before**:
```javascript
const TransactionList = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const response = await transactionService.getAll();
        setTransactions(response.data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  // Component logic
};
```

**After**:
```javascript
// hooks/useTransactions.js
const useTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true);
        const response = await transactionService.getAll();
        setTransactions(response.data.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  return { transactions, loading, error, refetch: fetchTransactions };
};

// In component
const TransactionList = () => {
  const { transactions, loading, error } = useTransactions();
  // Simplified component logic
};
```

### Optimize Database Queries
**Before**:
```csharp
public async Task<IEnumerable<Transaction>> GetAllWithDetailsAsync(int userId)
{
    var transactions = await _context.Transactions
        .Where(t => t.UserId == userId)
        .ToListAsync();
    
    // This causes N+1 queries
    foreach (var tx in transactions)
    {
        tx.Category = await _context.Categories.FindAsync(tx.CategoryId);
        tx.BankAccount = await _context.BankAccounts.FindAsync(tx.BankAccountId);
    }
    
    return transactions;
}
```

**After**:
```csharp
public async Task<IEnumerable<Transaction>> GetAllWithDetailsAsync(int userId)
{
    return await _context.Transactions
        .Include(t => t.Category)
        .Include(t => t.BankAccount)
        .Where(t => t.UserId == userId)
        .ToListAsync();
}
```

### Simplify Conditional Logic
**Before**:
```csharp
if (condition1)
{
    if (condition2)
    {
        if (condition3)
        {
            // Do something
        }
    }
}
```

**After**:
```csharp
if (!condition1) return;
if (!condition2) return;
if (!condition3) return;

// Do something (early return pattern)

// Or combine conditions
if (condition1 && condition2 && condition3)
{
    // Do something
}
```

## Performance Optimization Checklist

### Backend
- [ ] Use AsNoTracking() for read-only queries
- [ ] Implement pagination for large datasets
- [ ] Use eager loading (.Include) strategically
- [ ] Avoid N+1 query problems
- [ ] Add database indexes for frequently queried columns
- [ ] Use projection (.Select) instead of loading full entities
- [ ] Cache static/reference data
- [ ] Use async/await for all I/O operations

### Frontend
- [ ] Use React.memo for expensive components
- [ ] Use useCallback for stable function references
- [ ] Use useMemo for expensive calculations
- [ ] Implement lazy loading for routes
- [ ] Debounce expensive operations (search, API calls)
- [ ] Avoid inline function definitions in JSX
- [ ] Optimize re-renders (check dependencies)
- [ ] Use pagination for large lists

## Security Refactoring Checklist

- [ ] All endpoints have [Authorize] attribute
- [ ] All queries filter by authenticated user ID
- [ ] Input validation on all DTOs
- [ ] No sensitive data in logs or responses
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (no dangerouslySetInnerHTML)
- [ ] CSRF protection (if needed)
- [ ] Proper error messages (don't expose internals)

## Output Format

For each refactoring opportunity:

### 1. Location
File path and line numbers

### 2. Issue Category
Performance / Maintainability / Security / Testability / Readability

### 3. Severity
Critical / Important / Minor / Suggestion

### 4. Current Code
Show existing implementation

### 5. Proposed Refactoring
Provide improved code

### 6. Explanation
Describe why this is better

### 7. Impact
Estimated effort and benefits

### 8. Implementation Steps
Numbered steps to apply the refactoring safely

## Prioritization

Focus on:
1. **Critical** - Security issues, bugs, performance problems
2. **Important** - Maintainability issues, code duplication
3. **Minor** - Style inconsistencies, naming improvements
4. **Suggestions** - Nice-to-have optimizations

Provide a summary with:
- Total issues found
- Estimated effort for all refactorings
- Recommended order of implementation
- Potential risks or breaking changes
