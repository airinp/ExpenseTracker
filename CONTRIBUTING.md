# Contributing to ExpenseTracker

Thank you for your interest in contributing to ExpenseTracker! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Testing Requirements](#testing-requirements)
- [Pull Request Process](#pull-request-process)
- [Project Structure](#project-structure)

## Code of Conduct

- Be respectful and inclusive
- Provide constructive feedback
- Focus on what is best for the project
- Show empathy towards other contributors

## Getting Started

### Prerequisites

- .NET 9.0 SDK or later
- Node.js 18+ and npm
- SQL Server (LocalDB or full instance)
- Visual Studio 2022, VS Code, or Rider
- Git

### Initial Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/ExpenseTracker.git
   cd ExpenseTracker
   ```

2. **Backend Setup**
   ```bash
   cd ExpenseTracker.Api
   # Update connection string in appsettings.Development.json
   dotnet restore
   dotnet ef database update
   dotnet run
   ```
   API will be available at `https://localhost:7001`

3. **Frontend Setup**
   ```bash
   cd expense-tracker-web
   npm install
   npm start
   ```
   Web app will be available at `http://localhost:3000`

4. **Run Tests**
   ```bash
   # Backend tests
   cd ExpenseTracker.Tests
   dotnet test
   
   # Frontend tests
   cd expense-tracker-web
   npm test
   ```

## Development Workflow

### 1. Create a Feature Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/bug-description
```

Branch naming conventions:
- `feature/` - New features
- `fix/` - Bug fixes
- `refactor/` - Code refactoring
- `test/` - Adding tests
- `docs/` - Documentation changes

### 2. Make Your Changes

- Follow the [coding standards](#coding-standards)
- Write tests for new functionality
- Update documentation as needed
- Keep commits focused and atomic

### 3. Commit Your Changes

Use descriptive commit messages with prefixes:

```bash
git commit -m "feat: add budget tracking feature"
git commit -m "fix: resolve transaction deletion bug"
git commit -m "test: add unit tests for CategoryService"
git commit -m "refactor: simplify transaction query logic"
git commit -m "docs: update README with setup instructions"
```

### 4. Push and Create Pull Request

```bash
git push origin feature/your-feature-name
```

Then create a PR on GitHub with:
- Clear description of changes
- Link to related issues
- Screenshots (if UI changes)
- Testing notes

## Coding Standards

### Backend (C# / ASP.NET Core)

#### Naming Conventions
- **PascalCase**: Classes, methods, properties, namespaces
- **camelCase**: Parameters, local variables, private fields
- **UPPER_CASE**: Constants

#### Code Style
```csharp
// ✅ Good
public class TransactionService : ITransactionService
{
    private readonly ITransactionRepository _repository;
    private const int MAX_PAGE_SIZE = 100;

    public async Task<Transaction?> GetByIdAsync(int id, int userId)
    {
        if (id <= 0)
            throw new ArgumentException("Invalid ID", nameof(id));

        return await _repository.GetByIdAndUserAsync(id, userId);
    }
}

// ❌ Bad
public class transactionService
{
    ITransactionRepository repository;

    public Transaction GetById(int Id)  // Not async, PascalCase parameter
    {
        return repository.GetByIdAndUser(Id, 1);  // Hardcoded user
    }
}
```

#### Best Practices
- Always use `async/await` for I/O operations
- End async methods with `Async` suffix
- Use nullable reference types (`string?`, `int?`)
- Always filter data by authenticated user ID
- Use DTOs for API input/output (not domain models)
- Wrap responses in `ApiResponse<T>`
- Use `[Authorize]` on all protected endpoints
- Add XML documentation for public APIs

### Frontend (JavaScript / React)

#### Naming Conventions
- **PascalCase**: Components, classes
- **camelCase**: Functions, variables, props
- **UPPER_SNAKE_CASE**: Constants

#### Code Style
```javascript
// ✅ Good
import React, { useState, useEffect } from 'react';

const TransactionList = ({ userId, onTransactionClick }) => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, [userId]);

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

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="transaction-list">
      {transactions.map(tx => (
        <TransactionItem 
          key={tx.id} 
          transaction={tx}
          onClick={() => onTransactionClick(tx)}
        />
      ))}
    </div>
  );
};

export default TransactionList;
```

#### Best Practices
- Use functional components with hooks
- Destructure props in function parameters
- Use `useState` for component state, Context for shared state
- Always specify `useEffect` dependencies
- Handle loading, error, and success states
- Centralize API calls in service files
- Wrap API calls in try-catch blocks
- Use semantic HTML elements
- Add proper ARIA labels for accessibility

## Testing Requirements

### Backend Tests (xUnit)

**Required Coverage**: >80% for all new code

```csharp
[Fact]
public async Task GetAllByUser_WhenCalled_ReturnsUserTransactions()
{
    // Arrange
    var userId = 1;
    var transactions = new List<Transaction> { CreateTestTransaction() };
    _mockRepo.Setup(r => r.GetAllByUserAsync(userId))
        .ReturnsAsync(transactions);

    // Act
    var result = await _service.GetAllByUserAsync(userId);

    // Assert
    result.Should().NotBeNull();
    result.Should().HaveCount(1);
    _mockRepo.Verify(r => r.GetAllByUserAsync(userId), Times.Once);
}
```

**Test Naming**: `MethodName_Scenario_ExpectedResult`

**Must Test**:
- Happy path scenarios
- Edge cases (null, empty, boundary values)
- Error scenarios
- Authorization checks
- All public methods

### Frontend Tests (Jest/React Testing Library)

```javascript
test('displays transactions after loading', async () => {
  const mockTransactions = [
    { id: 1, description: 'Coffee', amount: -5.00 }
  ];
  
  transactionService.getAll.mockResolvedValue({
    data: { data: mockTransactions }
  });

  render(<TransactionList />);

  expect(screen.getByText(/loading/i)).toBeInTheDocument();

  await waitFor(() => {
    expect(screen.getByText('Coffee')).toBeInTheDocument();
  });
});
```

**Must Test**:
- Component rendering
- User interactions
- API calls and responses
- Error states
- Loading states
- Conditional rendering

## Pull Request Process

### Before Submitting

1. ✅ Code follows project standards
2. ✅ All tests pass locally
3. ✅ New tests added for new functionality
4. ✅ Code coverage meets >80% threshold
5. ✅ No console.log statements or commented code
6. ✅ Documentation updated (if needed)
7. ✅ Branch is up to date with main

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Related Issues
Closes #123

## Testing
- [ ] Unit tests added/updated
- [ ] Manual testing completed
- [ ] All tests passing

## Screenshots (if applicable)
Add screenshots for UI changes

## Checklist
- [ ] Code follows project standards
- [ ] Self-review completed
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No new warnings generated
```

### Review Process

1. **Automated Checks**: CI/CD runs tests and linting
2. **Code Review**: At least one approval required
3. **Testing**: Reviewers verify functionality
4. **Merge**: Squash and merge to main

### After Merge

- Delete feature branch
- Close related issues
- Update CHANGELOG (if exists)

## Project Structure

```
ExpenseTracker/
├── ExpenseTracker.Api/          # Backend API
│   ├── Controllers/             # API controllers
│   ├── Services/               # Business logic
│   ├── Repositories/           # Data access
│   ├── Models/                 # Domain models
│   ├── DTOs/                   # Data transfer objects
│   ├── Data/                   # DbContext
│   └── Middleware/             # Custom middleware
├── expense-tracker-web/        # Frontend React app
│   └── src/
│       ├── components/         # Reusable components
│       ├── pages/             # Page components
│       ├── services/          # API services
│       ├── context/           # React Context
│       └── utils/             # Utility functions
└── ExpenseTracker.Tests/       # Backend tests
    ├── Controllers/
    ├── Services/
    └── Repositories/
```

## Common Tasks

### Adding a New API Endpoint

1. Create model in `Models/`
2. Create DTOs in `DTOs/`
3. Create repository interface and implementation
4. Create service interface and implementation
5. Create controller
6. Register dependencies in `Program.cs`
7. Add DbSet to `AppDbContext`
8. Create and run EF migration
9. Add unit tests

Use the `.github/prompts/generate-api-endpoint.prompt.md` for guidance.

### Adding a New React Component

1. Create component file in `components/` or `pages/`
2. Create component stylesheet
3. Add necessary props and state
4. Implement logic and rendering
5. Add to appropriate route (if page)
6. Write tests in `.test.js` file

### Database Migrations

```bash
# Create new migration
dotnet ef migrations add MigrationName --project ExpenseTracker.Api

# Apply migration
dotnet ef database update --project ExpenseTracker.Api

# Remove last migration
dotnet ef migrations remove --project ExpenseTracker.Api
```

## Need Help?

- Check existing issues on GitHub
- Review documentation and code examples
- Ask questions in pull request comments
- Reach out to maintainers

## License

By contributing, you agree that your contributions will be licensed under the same license as the project.

Thank you for contributing to ExpenseTracker! 🎉
