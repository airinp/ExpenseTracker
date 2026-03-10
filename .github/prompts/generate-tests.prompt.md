---
title: Generate Unit Tests
description: Generate comprehensive unit tests for a class or component
variables:
  - name: file_path
    description: Path to the file that needs tests
    required: true
  - name: test_type
    description: Type of tests to generate (controller, service, repository, component)
    required: true
---

# Generate Unit Tests for {{ file_path }}

Generate comprehensive unit tests for the {{ test_type }} in `{{ file_path }}`.

## Requirements

### For Backend (C#/xUnit) Tests:
1. **File Naming**: Create test file as `[ClassName]Tests.cs` in ExpenseTracker.Tests
2. **Structure**:
   - Use xUnit framework
   - Use Moq for mocking dependencies
   - Use FluentAssertions for assertions
   - Follow Arrange-Act-Assert pattern

3. **Test Coverage**: Include tests for:
   - Happy path scenarios
   - Edge cases (null inputs, empty collections, boundary values)
   - Error scenarios (exceptions, validation failures)
   - Authorization checks (if applicable)
   - All public methods

4. **Naming Convention**: `MethodName_Scenario_ExpectedResult`
   - Example: `GetAll_WhenCalled_Returns200WithTransactions`
   - Example: `Create_WithInvalidData_Returns400`

5. **Mock Setup**:
   - Mock all dependencies in constructor
   - Use `Setup()` to configure mock behavior
   - Verify important interactions with `Verify()`

6. **For Controllers**:
   - Mock service layer dependencies
   - Use `ControllerTestHelper.SetCurrentUser()` to set authenticated user
   - Test `ActionResult` return types
   - Verify `ApiResponse<T>` structure
   - Test different HTTP status codes

7. **For Services**:
   - Mock repository dependencies
   - Test business logic thoroughly
   - Verify repository method calls
   - Test transaction handling

8. **For Repositories**:
   - Use in-memory database or mock DbContext
   - Test LINQ queries
   - Verify filtering by UserId

### For Frontend (Jest/React Testing Library) Tests:
1. **File Naming**: Create test file as `[ComponentName].test.js` in same directory
2. **Structure**:
   - Use React Testing Library
   - Use `@testing-library/user-event` for interactions
   - Mock API services

3. **Test Coverage**: Include tests for:
   - Component rendering
   - User interactions (clicks, form inputs)
   - Conditional rendering
   - API calls and async operations
   - Error states and loading states
   - Props handling

4. **Testing Patterns**:
   - Use `render()` from React Testing Library
   - Query by role, label, text (not test IDs)
   - Use `waitFor` for async operations
   - Use `findBy` queries for elements that appear asynchronously
   - Mock Context providers when needed

5. **Mock Setup**:
   - Mock service layer with `jest.mock()`
   - Mock successful and failed API responses
   - Reset mocks in `beforeEach`

## Example Backend Test Structure:

```csharp
using FluentAssertions;
using Microsoft.AspNetCore.Mvc;
using Moq;
using ExpenseTracker.Api.Controllers;
using ExpenseTracker.Api.Services.Interfaces;
using ExpenseTracker.Tests.Helpers;

namespace ExpenseTracker.Tests.Controllers;

public class [ClassName]Tests
{
    private readonly Mock<IService> _mockService = new();
    private readonly [ClassName] _sut;

    public [ClassName]Tests()
    {
        _sut = new [ClassName](_mockService.Object);
        ControllerTestHelper.SetCurrentUser(_sut, userId: 1);
    }

    [Fact]
    public async Task MethodName_Scenario_ExpectedResult()
    {
        // Arrange
        var expected = new SomeObject();
        _mockService.Setup(s => s.MethodAsync(It.IsAny<int>()))
            .ReturnsAsync(expected);

        // Act
        var result = await _sut.Method();

        // Assert
        result.Should().NotBeNull();
        var okResult = result.Result.Should().BeOfType<OkObjectResult>().Subject;
        // Add more assertions
    }
}
```

## Example Frontend Test Structure:

```javascript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ComponentName from './ComponentName';
import { serviceName } from '../services/serviceName';

jest.mock('../services/serviceName');

describe('ComponentName', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders component correctly', () => {
    render(<ComponentName />);
    expect(screen.getByRole('heading')).toBeInTheDocument();
  });

  test('handles user interaction', async () => {
    const user = userEvent.setup();
    render(<ComponentName />);
    
    await user.click(screen.getByRole('button', { name: /submit/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/success/i)).toBeInTheDocument();
    });
  });
});
```

## Output

Generate complete, production-ready test file(s) with:
- All necessary imports
- Proper test organization
- Descriptive test names
- Comprehensive test coverage (>80%)
- Clear arrange-act-assert sections
- Appropriate mocks and assertions
