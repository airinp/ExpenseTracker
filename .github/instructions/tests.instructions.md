# Testing Instructions

These instructions apply to all test files in the project.

## File Path Scope
Backend tests: `ExpenseTracker.Tests/**/*.cs`
Frontend tests: `expense-tracker-web/src/**/*.test.js`

## Testing Philosophy

**Test behavior, not implementation**
- Focus on what the code does, not how it does it
- Test from the user's perspective
- Avoid testing private methods directly
- Test public interfaces and contracts

**Write tests that provide confidence**
- Happy path scenarios (things work as expected)
- Edge cases (boundary conditions, empty data, nulls)
- Error scenarios (failures, exceptions, validation)
- Integration points (service interactions, database operations)

## Backend Testing (xUnit, Moq, FluentAssertions)

### Test File Organization

**File naming**: `[ClassName]Tests.cs`
```
ExpenseTracker.Tests/
├── Controllers/
│   ├── TransactionsControllerTests.cs
│   ├── CategoriesControllerTests.cs
│   └── BankAccountsControllerTests.cs
├── Services/
│   ├── TransactionServiceTests.cs
│   └── CategoryServiceTests.cs
└── Repositories/
    └── TransactionRepositoryTests.cs
```

### Test Class Structure

```csharp
using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Services.Interfaces;
using ExpenseTracker.Tests.Helpers;

namespace ExpenseTracker.Tests.Controllers;

public class ResourcesControllerTests
{
    // Mocks declared as readonly fields
    private readonly Mock<IResourceService> _mockService = new();
    private readonly Mock<ILogger<ResourcesController>> _mockLogger = new();
    
    // System Under Test (SUT)
    private readonly ResourcesController _sut;

    // Constructor for common setup
    public ResourcesControllerTests()
    {
        _sut = new ResourcesController(_mockService.Object, _mockLogger.Object);
        
        // Set authenticated user context
        ControllerTestHelper.SetCurrentUser(_sut, userId: 1);
    }

    // Helper method for creating test data
    private static Resource CreateTestResource(int id = 1)
    {
        return new Resource
        {
            Id = id,
            Name = "Test Resource",
            UserId = 1,
            CreatedAt = DateTime.UtcNow
        };
    }

    // Tests organized by method being tested
    // ── GetAll ────────────────────────────────────────

    [Fact]
    public async Task GetAll_WhenCalled_Returns200WithResources()
    {
        // Arrange
        var resources = new List<Resource> { CreateTestResource() };
        _mockService.Setup(s => s.GetAllByUserAsync(1))
            .ReturnsAsync(resources);

        // Act
        var result = await _sut.GetAll();

        // Assert
        result.Should().NotBeNull();
        var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
        var response = okResult.Value.Should().BeOfType<ApiResponse<IEnumerable<Resource>>>().Subject;
        response.Success.Should().BeTrue();
        response.Data.Should().HaveCount(1);
    }

    [Fact]
    public async Task GetAll_WhenNoResources_Returns200WithEmptyList()
    {
        // Arrange
        _mockService.Setup(s => s.GetAllByUserAsync(1))
            .ReturnsAsync(new List<Resource>());

        // Act
        var result = await _sut.GetAll();

        // Assert
        var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
        var response = okResult.Value.Should().BeOfType<ApiResponse<IEnumerable<Resource>>>().Subject;
        response.Data.Should().BeEmpty();
    }

    // ── Create ────────────────────────────────────────

    [Fact]
    public async Task Create_WithValidData_Returns201()
    {
        // Test implementation
    }

    [Fact]
    public async Task Create_WithInvalidData_Returns400()
    {
        // Test implementation
    }
}
```

### Test Naming Convention

**Pattern**: `MethodName_Scenario_ExpectedResult`

**Examples**:
```csharp
[Fact]
public async Task GetAll_WhenCalled_Returns200WithTransactions() { }

[Fact]
public async Task GetById_WhenTransactionExists_Returns200() { }

[Fact]
public async Task GetById_WhenTransactionNotFound_Returns404() { }

[Fact]
public async Task Create_WithValidData_Returns201AndCreatedTransaction() { }

[Fact]
public async Task Create_WithInvalidAmount_Returns400() { }

[Fact]
public async Task Update_WhenUnauthorized_Returns404() { }

[Fact]
public async Task Delete_WhenSuccessful_SoftDeletesTransaction() { }
```

### Arrange-Act-Assert Pattern

```csharp
[Fact]
public async Task GetById_WhenExists_ReturnsResource()
{
    // ── Arrange ──
    // Set up test data and mocks
    var expectedResource = CreateTestResource(id: 5);
    _mockService.Setup(s => s.GetByIdAndUserAsync(5, 1))
        .ReturnsAsync(expectedResource);

    // ── Act ──
    // Execute the method under test
    var result = await _sut.GetById(5);

    // ── Assert ──
    // Verify the results
    result.Should().NotBeNull();
    var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
    var response = okResult.Value.Should().BeOfType<ApiResponse<Resource>>().Subject;
    response.Success.Should().BeTrue();
    response.Data.Id.Should().Be(5);
    
    // Verify mock interactions
    _mockService.Verify(s => s.GetByIdAndUserAsync(5, 1), Times.Once);
}
```

### Mocking with Moq

**Setup return values**:
```csharp
// Return a value
_mockService.Setup(s => s.GetByIdAsync(1))
    .ReturnsAsync(resource);

// Return different values on successive calls
_mockService.SetupSequence(s => s.GetStatusAsync())
    .ReturnsAsync(Status.Pending)
    .ReturnsAsync(Status.Complete);

// Setup with any argument
_mockService.Setup(s => s.ProcessAsync(It.IsAny<Data>()))
    .ReturnsAsync(true);

// Setup with specific argument matching
_mockService.Setup(s => s.ProcessAsync(It.Is<Data>(d => d.Amount > 100)))
    .ReturnsAsync(true);
```

**Setup exceptions**:
```csharp
_mockService.Setup(s => s.GetByIdAsync(999))
    .ThrowsAsync(new NotFoundException("Resource not found"));
```

**Verify method calls**:
```csharp
// Verify called once
_mockService.Verify(s => s.CreateAsync(It.IsAny<Resource>()), Times.Once);

// Verify called specific times
_mockService.Verify(s => s.LogAsync(It.IsAny<string>()), Times.Exactly(3));

// Verify never called
_mockService.Verify(s => s.DeleteAsync(It.IsAny<int>()), Times.Never);

// Verify with specific arguments
_mockService.Verify(
    s => s.UpdateAsync(It.Is<Resource>(r => r.Id == 5)),
    Times.Once
);
```

### FluentAssertions

**Use readable assertions**:
```csharp
// ✅ GOOD - FluentAssertions
result.Should().NotBeNull();
result.Should().BeOfType<OkObjectResult>();
result.Data.Should().HaveCount(5);
result.Success.Should().BeTrue();
result.Message.Should().Contain("success");

// ❌ AVOID - xUnit Assert
Assert.NotNull(result);
Assert.IsType<OkObjectResult>(result);
Assert.Equal(5, result.Data.Count);
Assert.True(result.Success);
```

**Collection assertions**:
```csharp
items.Should().HaveCount(3);
items.Should().NotBeEmpty();
items.Should().Contain(item => item.Id == 5);
items.Should().OnlyContain(item => item.UserId == 1);
items.Should().BeInAscendingOrder(item => item.CreatedAt);
```

**Exception assertions**:
```csharp
// Async method
await _sut.Invoking(s => s.ProcessInvalidDataAsync())
    .Should().ThrowAsync<ValidationException>()
    .WithMessage("Invalid data");

// Sync method
Action act = () => _sut.ProcessInvalidData();
act.Should().Throw<ValidationException>();
```

### Testing Controllers

**Key points**:
- Mock service dependencies
- Set authenticated user with `ControllerTestHelper.SetCurrentUser()`
- Test return types (`ActionResult<T>`)
- Verify HTTP status codes
- Verify `ApiResponse<T>` structure
- Verify service method calls

```csharp
[Fact]
public async Task Create_WithValidData_Returns201()
{
    // Arrange
    var dto = new CreateResourceDto { Name = "Test", Amount = 100 };
    var createdResource = new Resource { Id = 1, Name = "Test", Amount = 100 };
    
    _mockService.Setup(s => s.CreateAsync(It.IsAny<Resource>()))
        .ReturnsAsync(createdResource);

    // Act
    var result = await _sut.Create(dto);

    // Assert
    result.Should().NotBeNull();
    var createdResult = result.Result.Should().BeOfType<CreatedAtActionResult>().Subject;
    createdResult.StatusCode.Should().Be(201);
    
    var response = createdResult.Value.Should().BeOfType<ApiResponse<Resource>>().Subject;
    response.Success.Should().BeTrue();
    response.Data.Id.Should().Be(1);
    
    // Verify the service was called
    _mockService.Verify(s => s.CreateAsync(It.Is<Resource>(r => 
        r.Name == "Test" && r.UserId == 1
    )), Times.Once);
}
```

### Testing Services

**Key points**:
- Mock repository dependencies
- Test business logic
- Verify repository calls
- Test validation logic
- Test error handling

```csharp
public class ResourceServiceTests
{
    private readonly Mock<IResourceRepository> _mockRepo = new();
    private readonly ResourceService _sut;

    public ResourceServiceTests()
    {
        _sut = new ResourceService(_mockRepo.Object);
    }

    [Fact]
    public async Task CreateAsync_SetsCreatedAt()
    {
        // Arrange
        var resource = new Resource { Name = "Test" };
        _mockRepo.Setup(r => r.AddAsync(It.IsAny<Resource>()))
            .ReturnsAsync((Resource r) => r);

        // Act
        var result = await _sut.CreateAsync(resource);

        // Assert
        result.CreatedAt.Should().BeCloseTo(DateTime.UtcNow, precision: TimeSpan.FromSeconds(1));
        _mockRepo.Verify(r => r.AddAsync(It.Is<Resource>(res => 
            res.CreatedAt != default
        )), Times.Once);
    }
}
```

### Test Coverage Goals

- **Target**: >80% code coverage
- **Focus**: Critical business logic, controllers, services
- **Less critical**: DTOs, simple properties, generated code

**Run coverage**:
```bash
dotnet test /p:CollectCoverage=true /p:CoverletOutputFormat=opencover
```

## Frontend Testing (Jest, React Testing Library)

### Test File Organization

**File naming**: `[ComponentName].test.js` (same directory as component)
```
src/
├── components/
│   ├── TransactionList.js
│   ├── TransactionList.test.js
│   ├── StatCard.js
│   └── StatCard.test.js
└── pages/
    ├── Dashboard.js
    └── Dashboard.test.js
```

### Test Structure

```javascript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import TransactionList from './TransactionList';
import { transactionService } from '../services/transactionService';

// Mock the service
jest.mock('../services/transactionService');

// Wrapper for providers
const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('TransactionList', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders loading state initially', () => {
    transactionService.getAll.mockResolvedValue({ data: { data: [] } });
    
    renderWithRouter(<TransactionList />);
    
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  test('displays transactions after loading', async () => {
    const mockTransactions = [
      { id: 1, description: 'Coffee', amount: -5.00 },
      { id: 2, description: 'Salary', amount: 3000.00 }
    ];
    
    transactionService.getAll.mockResolvedValue({
      data: { data: mockTransactions }
    });

    renderWithRouter(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText('Coffee')).toBeInTheDocument();
      expect(screen.getByText('Salary')).toBeInTheDocument();
    });
  });

  test('displays error message on failure', async () => {
    transactionService.getAll.mockRejectedValue(new Error('Network error'));

    renderWithRouter(<TransactionList />);

    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });

  test('handles transaction click', async () => {
    const user = userEvent.setup();
    const onTransactionClick = jest.fn();
    const mockTransactions = [
      { id: 1, description: 'Coffee', amount: -5.00 }
    ];
    
    transactionService.getAll.mockResolvedValue({
      data: { data: mockTransactions }
    });

    renderWithRouter(<TransactionList onTransactionClick={onTransactionClick} />);

    await waitFor(() => {
      expect(screen.getByText('Coffee')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Coffee'));

    expect(onTransactionClick).toHaveBeenCalledWith(mockTransactions[0]);
  });
});
```

### Query Priorities

**Prefer queries by role/label (accessible)**:
```javascript
// ✅ GOOD - accessible queries
screen.getByRole('button', { name: /submit/i })
screen.getByLabelText(/email/i)
screen.getByText(/welcome/i)
screen.getByPlaceholderText(/search/i)

// ❌ AVOID - test implementation detail
screen.getByTestId('submit-btn')
screen.getByClassName('email-input')
```

### Async Testing

**Use waitFor for async operations**:
```javascript
await waitFor(() => {
  expect(screen.getByText('Loaded')).toBeInTheDocument();
});

// With timeout
await waitFor(() => {
  expect(screen.getByText('Loaded')).toBeInTheDocument();
}, { timeout: 3000 });
```

**Use findBy queries (combines getBy + waitFor)**:
```javascript
// These wait automatically
const element = await screen.findByText('Loaded');
const button = await screen.findByRole('button', { name: /submit/i });
```

### User Interactions

**Use userEvent for realistic interactions**:
```javascript
import userEvent from '@testing-library/user-event';

test('submits form', async () => {
  const user = userEvent.setup();
  render(<MyForm />);
  
  // Type into input
  await user.type(screen.getByLabelText(/email/i), 'test@example.com');
  
  // Click button
  await user.click(screen.getByRole('button', { name: /submit/i }));
  
  // Select from dropdown
  await user.selectOptions(screen.getByLabelText(/category/i), 'food');
  
  // Check checkbox
  await user.click(screen.getByRole('checkbox', { name: /agree/i }));
});
```

### Mocking

**Mock API services**:
```javascript
jest.mock('../services/transactionService');

// Mock successful response
transactionService.getAll.mockResolvedValue({
  data: { success: true, data: [] }
});

// Mock error
transactionService.getAll.mockRejectedValue(new Error('API Error'));

// Mock different responses in same test
transactionService.create.mockResolvedValueOnce({ data: { success: true } });
transactionService.create.mockRejectedValueOnce(new Error('Validation error'));
```

**Mock Context providers**:
```javascript
import { AuthContext } from '../context/AuthContext';

const mockAuthContextValue = {
  user: { id: 1, username: 'testuser' },
  isAuthenticated: true,
  login: jest.fn(),
  logout: jest.fn()
};

render(
  <AuthContext.Provider value={mockAuthContextValue}>
    <MyComponent />
  </AuthContext.Provider>
);
```

### Test Coverage

**What to test**:
- Component renders correctly
- Conditional rendering (loading, error, empty states)
- User interactions (clicks, form inputs, etc.)
- API calls are made with correct params
- State updates correctly
- Callbacks/props are called correctly
- Navigation works

**What NOT to test**:
- Implementation details (state variable names, etc.)
- Third-party libraries
- CSS styles (unless critical to functionality)

## General Testing Best Practices

### Do's
- ✅ Test behavior, not implementation
- ✅ Use descriptive test names
- ✅ Follow Arrange-Act-Assert pattern
- ✅ Test one thing per test
- ✅ Make tests independent
- ✅ Use meaningful test data
- ✅ Test edge cases and error scenarios
- ✅ Keep tests simple and readable
- ✅ Mock external dependencies
- ✅ Clean up after tests (reset mocks)

### Don'ts
- ❌ Test private methods directly
- ❌ Test framework/library code
- ❌ Make tests depend on each other
- ❌ Use magic numbers without explanation
- ❌ Skip error case testing
- ❌ Leave commented-out tests
- ❌ Write brittle tests (testing exact strings, etc.)
- ❌ Test too many things in one test

## Running Tests

### Backend
```bash
# Run all tests
dotnet test

# Run specific test file
dotnet test --filter "FullyQualifiedName~TransactionsControllerTests"

# Run with coverage
dotnet test /p:CollectCoverage=true

# Watch mode
dotnet watch test
```

### Frontend
```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Run specific test file
npm test -- TransactionList.test.js

# Update snapshots
npm test -- -u
```

## Code Review Checklist (Testing)

Before submitting code, verify:
- [ ] All new functionality has tests
- [ ] Test names follow naming convention
- [ ] Tests use Arrange-Act-Assert pattern
- [ ] Edge cases and errors tested
- [ ] Mocks properly configured
- [ ] Tests are independent
- [ ] All tests pass locally
- [ ] Coverage meets >80% threshold
- [ ] No commented-out tests
- [ ] Tests use FluentAssertions (backend)
- [ ] Tests query by role/label (frontend)
