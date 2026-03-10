# GitHub Copilot Instructions for ExpenseTracker

## Project Overview
ExpenseTracker is a full-stack personal finance management application consisting of:
- **Backend**: ASP.NET Core 9.0 Web API with SQL Server
- **Frontend**: React 19 with React Router and Context API
- **Testing**: xUnit with FluentAssertions and Moq for backend, Jest/React Testing Library for frontend

## Architecture Patterns

### Backend (C# / ASP.NET Core)
- **Layered Architecture**: Controllers → Services → Repositories → Data Access
- **Repository Pattern**: Generic `IRepository<T>` with specific implementations
- **Dependency Injection**: All services and repositories registered with scoped lifetime
- **Authentication**: JWT-based authentication with Bearer tokens
- **Entity Framework Core**: Code-first approach with migrations
- **API Response Pattern**: All responses wrapped in `ApiResponse<T>` with status, message, and data

### Frontend (React / JavaScript)
- **Component Pattern**: Functional components with hooks
- **State Management**: React Context API (AuthContext, CurrencyContext)
- **Routing**: React Router v6+ with protected routes
- **API Communication**: Axios with centralized service layer
- **Styling**: CSS with component-level stylesheets

## Coding Standards

### C# Conventions
- **Naming**: PascalCase for classes, methods, properties; camelCase for parameters and local variables
- **Access Modifiers**: Always explicitly declare (public, private, protected, internal)
- **Async Methods**: Always end with "Async" suffix (e.g., `GetAllAsync`, `CreateAsync`)
- **Null Handling**: Use nullable reference types (`string?`, `int?`)
- **DTOs**: Use separate DTOs for Create, Update, and Response operations
- **Controllers**: 
  - Inherit from `ApiControllerBase`
  - Use `[Authorize]` attribute for protected endpoints
  - Use `ExecuteAsync` helper for consistent error handling
  - Get current user ID via `GetCurrentUserId()` method

### JavaScript/React Conventions
- **Components**: Use functional components with hooks
- **File Naming**: PascalCase for component files (e.g., `TransactionsTable.js`)
- **Props Destructuring**: Destructure props in function parameters
- **State Hooks**: Use `useState` for local state, Context for shared state
- **Effects**: Use `useEffect` with proper dependency arrays
- **Error Handling**: Wrap API calls in try-catch blocks
- **Services**: Centralize API calls in service files (e.g., `transactionService.js`)

## Testing Requirements

### Backend Testing (xUnit)
- **Test File Naming**: `[ClassName]Tests.cs` (e.g., `TransactionsControllerTests.cs`)
- **Test Method Naming**: Use descriptive names following pattern `MethodName_Scenario_ExpectedResult`
- **Mocking**: Use Moq for dependencies
- **Assertions**: Use FluentAssertions for readable assertions (`.Should().Be()`, `.Should().NotBeNull()`)
- **Test Structure**: Arrange-Act-Assert pattern
- **Coverage Target**: Aim for >80% code coverage
- **Setup**: Use constructor for common setup, private helper methods for test data creation

### Frontend Testing (Jest/React Testing Library)
- **Test File Naming**: `[ComponentName].test.js`
- **User-Centric Testing**: Test user interactions, not implementation details
- **Async Testing**: Use `waitFor` and `findBy` queries for async operations
- **Mocking**: Mock API calls using Jest mocks
- **Coverage**: Test happy paths, error states, and edge cases

## Security Guidelines

### Authentication & Authorization
- **All API endpoints** (except `/api/auth/login` and `/api/auth/register`) must use `[Authorize]` attribute
- **User Isolation**: Always filter data by current user ID using `GetCurrentUserId()`
- **JWT Tokens**: Store securely in localStorage or httpOnly cookies
- **Password Handling**: Never log or return passwords in responses

### Input Validation
- **DTOs**: Use data annotations for validation (`[Required]`, `[Range]`, `[EmailAddress]`)
- **Model State**: Check `ModelState.IsValid` in controllers (automatically handled by `[ApiController]`)
- **SQL Injection**: Always use parameterized queries via Entity Framework
- **XSS Prevention**: React escapes by default; be cautious with `dangerouslySetInnerHTML`

## API Design Conventions

### REST Patterns
- **GET** `/api/[controller]` - Get all resources (filtered by user)
- **GET** `/api/[controller]/{id}` - Get single resource
- **POST** `/api/[controller]` - Create new resource
- **PUT** `/api/[controller]/{id}` - Update entire resource
- **PATCH** `/api/[controller]/{id}` - Partial update
- **DELETE** `/api/[controller]/{id}` - Delete resource (soft delete preferred)

### Response Structure
All API responses should use the `ApiResponse<T>` wrapper:
```csharp
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... }
}
```

### HTTP Status Codes
- **200 OK**: Successful GET, PUT, PATCH
- **201 Created**: Successful POST
- **204 No Content**: Successful DELETE
- **400 Bad Request**: Validation errors
- **401 Unauthorized**: Missing or invalid token
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Unhandled exceptions (logged)

## Database Patterns

### Entity Framework Core
- **Foreign Keys**: Always define both navigation properties and FK properties
- **Soft Delete**: Use `IsDeleted` flag instead of hard deletes where appropriate
- **Timestamps**: Include `CreatedAt` and `UpdatedAt` for audit trails
- **Migrations**: Use descriptive names (e.g., `AddBankAccounts`, `AddCategoryType`)
- **Seeding**: Implement seed data in `Program.cs` for transaction types, default categories

### Query Patterns
- **Eager Loading**: Use `.Include()` for related entities when needed
- **User Filtering**: Always filter by `UserId` in repository methods
- **Async Operations**: Always use async methods (`ToListAsync`, `FirstOrDefaultAsync`)

## Error Handling

### Backend
- **Middleware**: Use `ErrorHandlingMiddleware` for global exception handling
- **Logging**: Log errors with appropriate severity levels
- **User-Friendly Messages**: Return meaningful error messages without exposing internal details
- **Validation**: Return 400 with specific validation errors

### Frontend
- **Try-Catch**: Wrap all API calls in try-catch blocks
- **User Feedback**: Show error messages to users via UI components
- **Error States**: Manage error state in components and display appropriately
- **Loading States**: Always show loading indicators during async operations

## Additional Guidelines

### Performance
- **Backend**: Use pagination for large datasets, optimize EF queries, avoid N+1 problems
- **Frontend**: Lazy load routes, memoize expensive calculations, debounce search inputs

### Accessibility
- **Semantic HTML**: Use proper HTML elements (`<button>`, `<nav>`, `<main>`)
- **ARIA Labels**: Add labels for screen readers where needed
- **Keyboard Navigation**: Ensure all interactive elements are keyboard accessible

### Code Organization
- **Single Responsibility**: Each class/component should have one clear purpose
- **DRY Principle**: Extract reusable logic into utilities/helpers
- **File Length**: Keep files under 300 lines; split large files into smaller modules
- **Comments**: Use comments for complex business logic, not obvious code

## Git Commit Conventions
- Use descriptive commit messages
- Prefix commits: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`
- Reference issue numbers when applicable

## When Generating Code
1. Follow the existing project structure and patterns
2. Include appropriate error handling and logging
3. Add comprehensive tests for new functionality
4. Update DTOs if adding/modifying API endpoints
5. Ensure proper authorization checks
6. Add XML documentation comments for public APIs
7. Consider performance and security implications
