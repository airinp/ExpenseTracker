# ExpenseTracker Architecture

## System Overview

ExpenseTracker is a full-stack web application for personal finance management. The system follows a traditional three-tier architecture with a clear separation between the presentation layer (React frontend), business logic layer (ASP.NET Core API), and data access layer (SQL Server database).

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         React 19 Single Page Application             │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐   │   │
│  │  │   Pages    │  │ Components │  │  Services  │   │   │
│  │  └────────────┘  └────────────┘  └────────────┘   │   │
│  │  ┌────────────┐  ┌────────────┐                     │   │
│  │  │  Context   │  │   Utils    │                     │   │
│  │  └────────────┘  └────────────┘                     │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/REST (JSON)
                            │ JWT Authentication
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         ASP.NET Core 9.0 Web API                     │   │
│  │                                                       │   │
│  │  ┌────────────────────────────────────────────────┐ │   │
│  │  │           Middleware Pipeline              │ │   │
│  │  │  Authentication → ErrorHandling → CORS     │ │   │
│  │  └────────────────────────────────────────────────┘ │   │
│  │                                                       │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐   │   │
│  │  │Controllers │→ │  Services  │→ │Repositories│   │   │
│  │  └────────────┘  └────────────┘  └────────────┘   │   │
│  │        │               │                 │          │   │
│  │        │               │                 │          │   │
│  │        ↓               ↓                 ↓          │   │
│  │     DTOs          Business Logic    Data Access    │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Entity Framework Core
                            │ SQL Queries (LINQ)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                        DATA LAYER                            │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              SQL Server Database                     │   │
│  │  ┌──────────┐ ┌──────────┐ ┌────────────┐         │   │
│  │  │  Users   │ │BankAccounts│ │Transactions│         │   │
│  │  └──────────┘ └──────────┘ └────────────┘         │   │
│  │  ┌──────────┐ ┌──────────┐                         │   │
│  │  │Categories│ │   Types  │                         │   │
│  │  └──────────┘ └──────────┘                         │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Frontend Architecture (React)

### Component Hierarchy

```
App (Router + Providers)
├── AuthProvider (Context)
│   └── CurrencyProvider (Context)
│       ├── LoginPage
│       ├── RegisterPage
│       └── PrivateRoute
│           ├── Dashboard (Main Page)
│           │   ├── Sidebar
│           │   ├── StatCard (x3)
│           │   ├── AccountsSection
│           │   │   └── Account Cards
│           │   ├── ChartSection
│           │   └── TransactionsTable
│           ├── TransactionsPage
│           │   └── Transaction Management
│           ├── CategoriesPage
│           │   └── Category Management
│           ├── AnalyticsPage
│           │   └── Charts & Reports
│           └── SettingsPage
│               └── User Settings
```

### State Management

**React Context API**:
- **AuthContext**: User authentication state, login/logout functions, JWT token
- **CurrencyContext**: Multi-currency support, conversion rates, formatting utilities

**Component State** (`useState`):
- Local UI state (modals, forms, loading indicators)
- Component-specific data that doesn't need global access

**Data Flow**:
1. User action triggers event handler
2. Handler calls service layer
3. Service makes HTTP request to API
4. Response updates component state
5. React re-renders affected components

### Service Layer

Purpose: Centralize all API communication

```javascript
// services/transactionService.js
export const transactionService = {
  getAll: () => api.get('/api/transactions'),
  getById: (id) => api.get(`/api/transactions/${id}`),
  create: (data) => api.post('/api/transactions', data),
  update: (id, data) => api.put(`/api/transactions/${id}`, data),
  delete: (id) => api.delete(`/api/transactions/${id}`)
};
```

Benefits:
- Single source of truth for API endpoints
- Easy to mock for testing
- Consistent error handling
- Simplified component code

## Backend Architecture (ASP.NET Core)

### Layered Architecture Pattern

```
┌──────────────────────────────────────────────┐
│         Controllers (Presentation)           │  ← HTTP Requests/Responses
│  - Route handling                            │  ← DTOs for input/output
│  - Request/response mapping                  │  ← Authentication/Authorization
│  - HTTP status codes                         │
└──────────────────┬───────────────────────────┘
                   │
                   ↓
┌──────────────────────────────────────────────┐
│         Services (Business Logic)            │  ← Business rules
│  - Domain logic                              │  ← Validation
│  - Data transformation                       │  ← Orchestration
│  - Transaction management                    │
└──────────────────┬───────────────────────────┘
                   │
                   ↓
┌──────────────────────────────────────────────┐
│       Repositories (Data Access)             │  ← Query building
│  - CRUD operations                           │  ← Data filtering
│  - Query optimization                        │  ← EF Core queries
│  - Data persistence                          │
└──────────────────┬───────────────────────────┘
                   │
                   ↓
┌──────────────────────────────────────────────┐
│         DbContext (ORM Layer)                │  ← Entity Framework Core
│  - Entity mappings                           │  ← Database connection
│  - Change tracking                           │  ← SQL generation
└──────────────────────────────────────────────┘
```

### Repository Pattern

**Generic Repository** (`IRepository<T>`):
```csharp
public interface IRepository<T> where T : class
{
    Task<T?> GetByIdAsync(int id);
    Task<IEnumerable<T>> GetAllAsync();
    Task<T> AddAsync(T entity);
    Task UpdateAsync(T entity);
    Task DeleteAsync(int id);
}
```

**Specialized Repositories**:
- `ITransactionRepository` - Custom query methods for transactions
- `ICategoryRepository` - Category-specific operations
- `IBankAccountRepository` - Account balance management

Benefits:
- Abstraction over data access
- Easy to unit test (mock repositories)
- Consistent data access patterns
- Database-agnostic business logic

### Dependency Injection

All dependencies registered in `Program.cs`:

```csharp
// Repositories
builder.Services.AddScoped<ITransactionRepository, TransactionRepository>();
builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();

// Services
builder.Services.AddScoped<ITransactionService, TransactionService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
```

**Scoped Lifetime**: New instance per HTTP request, ideal for database operations.

### Middleware Pipeline

Request processing order:

```
HTTP Request
    ↓
1. Authentication Middleware (JWT validation)
    ↓
2. Authorization Middleware (policy checks)
    ↓
3. CORS Middleware (cross-origin requests)
    ↓
4. Error Handling Middleware (exception catching)
    ↓
5. Routing Middleware (endpoint matching)
    ↓
6. Controller Action Execution
    ↓
HTTP Response
```

**Custom Middleware**:
- `ErrorHandlingMiddleware`: Global exception handler, returns standardized error responses

## Data Layer

### Database Schema

```sql
Users
├── Id (PK)
├── Username
├── Email
├── PasswordHash
└── CreatedAt

BankAccounts
├── Id (PK)
├── UserId (FK → Users)
├── Name
├── AccountNumber
├── Balance
├── Currency
└── IsDeleted (Soft Delete)

Transactions
├── Id (PK)
├── UserId (FK → Users)
├── BankAccountId (FK → BankAccounts)
├── CategoryId (FK → Categories)
├── TransactionTypeId (FK → TransactionTypes)
├── Amount
├── Description
├── TransactionDate
├── AccountFromId (FK → BankAccounts, for transfers)
├── AccountToId (FK → BankAccounts, for transfers)
├── AmountTo (for currency conversions)
└── CreatedAt

Categories
├── Id (PK)
├── UserId (FK → Users)
├── Name
├── Type (Income/Expense)
└── IsDefault

TransactionTypes
├── Id (PK)
├── Name (Income, Expense, Transfer)
└── IsDefault
```

### Entity Framework Core

**Approach**: Code-First with Migrations

**Key Features**:
- Automatic migration generation
- LINQ-based queries
- Change tracking
- Lazy/eager loading support
- Transaction management

**Example Query**:
```csharp
return await _context.Transactions
    .Where(t => t.UserId == userId && !t.IsDeleted)
    .Include(t => t.Category)
    .Include(t => t.BankAccount)
    .OrderByDescending(t => t.TransactionDate)
    .ToListAsync();
```

### Data Patterns

**Soft Delete**: entities marked as `IsDeleted` rather than physically removed
**Timestamps**: `CreatedAt` and `UpdatedAt` for audit trails
**User Isolation**: All queries filtered by `UserId` for data security

## Security Architecture

### Authentication Flow

```
1. User submits credentials
   ↓
2. AuthController validates credentials
   ↓
3. Generate JWT token with user claims
   ↓
4. Return token to client
   ↓
5. Client stores token (localStorage)
   ↓
6. Client includes token in Authorization header
   ↓
7. JWT Middleware validates token
   ↓
8. Set User Principal (claims)
   ↓
9. Authorization checks in controllers
```

### JWT Token Structure

```json
{
  "sub": "user@example.com",
  "userId": "123",
  "username": "john_doe",
  "exp": 1735689600,
  "iss": "ExpenseTrackerAPI",
  "aud": "ExpenseTrackerClient"
}
```

### Authorization Strategy

**Attribute-Based**:
- `[Authorize]` on all controllers except Auth
- `[AllowAnonymous]` on Login/Register

**User Isolation**:
- All data access filtered by `GetCurrentUserId()`
- No cross-user data leakage possible

**Input Validation**:
- Data annotations on DTOs
- Model state validation
- Business rule validation in services

## API Design

### RESTful Conventions

| Method | Endpoint                | Action              | Response       |
|--------|------------------------|---------------------|----------------|
| GET    | /api/transactions      | Get all user tx     | 200 + array    |
| GET    | /api/transactions/{id} | Get specific tx     | 200 or 404     |
| POST   | /api/transactions      | Create new tx       | 201 + created  |
| PUT    | /api/transactions/{id} | Update entire tx    | 200 or 404     |
| DELETE | /api/transactions/{id} | Delete tx (soft)    | 200 or 404     |

### Response Format

All responses use `ApiResponse<T>` wrapper:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { /* actual data */ }
}
```

Error response:
```json
{
  "success": false,
  "message": "Error description",
  "data": null
}
```

## Testing Strategy

### Backend Testing (xUnit + Moq)

**Unit Tests**:
- Controllers: Mock services, test HTTP responses
- Services: Mock repositories, test business logic
- Repositories: In-memory database or mock DbContext

**Test Structure**:
```csharp
public class TransactionsControllerTests
{
    private readonly Mock<ITransactionService> _mockService;
    private readonly TransactionsController _controller;

    public TransactionsControllerTests()
    {
        _mockService = new Mock<ITransactionService>();
        _controller = new TransactionsController(_mockService.Object);
        ControllerTestHelper.SetCurrentUser(_controller, userId: 1);
    }

    [Fact]
    public async Task GetAll_Returns200WithTransactions()
    {
        // Arrange, Act, Assert
    }
}
```

### Frontend Testing (Jest + React Testing Library)

**Component Tests**:
- Rendering
- User interactions
- API calls (mocked)
- State changes
- Error handling

**Test Structure**:
```javascript
describe('TransactionsTable', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('displays transactions after loading', async () => {
    // Arrange, Act, Assert
  });
});
```

## Deployment Architecture

### Development Environment

```
Local Machine
├── Backend: https://localhost:7001 (Kestrel)
├── Frontend: http://localhost:3000 (React Dev Server)
└── Database: SQL Server LocalDB
```

### Production Environment (Recommended)

```
Azure/AWS
├── Frontend: Static Web App / S3 + CloudFront
├── Backend: App Service / EC2 + Load Balancer
└── Database: Azure SQL / RDS SQL Server
```

**Environment-Specific Configuration**:
- `appsettings.Development.json` - Local development
- `appsettings.Production.json` - Production settings
- Environment variables for secrets (connection strings, JWT keys)

## Performance Considerations

### Backend Optimizations

1. **Database Queries**:
   - Use `.AsNoTracking()` for read-only queries
   - Implement pagination for large datasets
   - Use eager loading strategically (`.Include()`)
   - Avoid N+1 query problems

2. **Caching**:
   - Cache static data (transaction types, default categories)
   - Response caching for expensive queries
   - Distributed cache for multi-instance deployments

3. **Async/Await**:
   - All I/O operations are async
   - Maximizes server throughput

### Frontend Optimizations

1. **Code Splitting**:
   - Lazy load route components
   - Dynamic imports for heavy libraries

2. **Memoization**:
   - `useMemo` for expensive calculations
   - `useCallback` for stable function references

3. **Asset Optimization**:
   - Minification and bundling (production build)
   - Image optimization
   - Tree shaking

## Scalability Considerations

### Horizontal Scaling

- Stateless API design (JWT, no session state)
- Multiple API instances behind load balancer
- Database connection pooling

### Vertical Scaling

- Increase server resources (CPU, RAM)
- Database query optimization
- Indexing strategy

### Future Enhancements

- Redis for distributed caching
- Message queue for async processing (RabbitMQ, Azure Service Bus)
- Microservices architecture (if needed)
- Read replicas for database

## Technology Stack Summary

### Backend
- **.NET 9.0** - Core framework
- **ASP.NET Core** - Web API framework
- **Entity Framework Core** - ORM
- **SQL Server** - Database
- **JWT** - Authentication
- **xUnit** - Testing framework
- **Moq** - Mocking framework
- **FluentAssertions** - Assertion library

### Frontend
- **React 19** - UI library
- **React Router** - Client-side routing
- **Context API** - State management
- **Axios** - HTTP client
- **Recharts** - Data visualization
- **Lucide React** - Icons
- **Jest** - Testing framework
- **React Testing Library** - Component testing

### Development Tools
- **Git** - Version control
- **Visual Studio / VS Code** - IDE
- **Postman / Swagger** - API testing
- **npm** - Package management

## Conclusion

ExpenseTracker follows industry-standard architectural patterns prioritizing:
- **Separation of Concerns**: Clear layer boundaries
- **Testability**: Dependency injection and interface-based design
- **Security**: Authentication, authorization, and data isolation
- **Maintainability**: Clean code, consistent patterns, comprehensive testing
- **Scalability**: Stateless design, async operations, optimization strategies

For more information, see:
- [CONTRIBUTING.md](CONTRIBUTING.md) - Development guidelines
- [.github/copilot-instructions.md](.github/copilot-instructions.md) - Coding standards
- API documentation: Run the API and visit `/swagger`
