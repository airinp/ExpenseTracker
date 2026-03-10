---
title: Code Review Checklist
description: Perform a comprehensive code review following project standards
variables:
  - name: file_paths
    description: Comma-separated list of file paths to review
    required: false
---

# Code Review Checklist

Perform a thorough code review for the changed files{{ file_paths ? " (" + file_paths + ")" : "" }}, evaluating against project standards and best practices.

## Review Categories

### 1. Architecture & Design
- [ ] Follows layered architecture (Controllers → Services → Repositories → Data)
- [ ] Proper separation of concerns
- [ ] Single Responsibility Principle applied
- [ ] No business logic in controllers
- [ ] Appropriate use of dependency injection
- [ ] Consistent with existing patterns in the codebase

### 2. Code Quality

#### Backend (C#)
- [ ] Follows C# naming conventions (PascalCase for classes/methods, camelCase for parameters)
- [ ] Async methods properly named with "Async" suffix
- [ ] No unused using statements
- [ ] Proper null handling with nullable reference types
- [ ] No magic numbers or hardcoded strings (use constants)
- [ ] XML documentation for public APIs
- [ ] Proper exception handling
- [ ] No code duplication (DRY principle)

#### Frontend (JavaScript/React)
- [ ] Functional components with hooks
- [ ] Proper props destructuring
- [ ] No prop drilling (use Context where appropriate)
- [ ] useEffect dependencies correctly specified
- [ ] No unnecessary re-renders
- [ ] Components are reasonably sized (<300 lines)
- [ ] Proper event handler naming (handleX, onX)

### 3. Security

- [ ] **Authentication**: All protected endpoints use `[Authorize]` attribute
- [ ] **User Isolation**: Data filtered by current user ID (`GetCurrentUserId()`)
- [ ] **Input Validation**: DTOs have proper validation attributes
- [ ] **SQL Injection**: Using parameterized queries (EF Core)
- [ ] **XSS Prevention**: No `dangerouslySetInnerHTML` without sanitization
- [ ] **Sensitive Data**: No passwords, tokens, or secrets in logs or responses
- [ ] **HTTPS**: API calls use HTTPS in production
- [ ] **CORS**: CORS policy appropriately configured

### 4. Testing

- [ ] Unit tests included for new functionality
- [ ] Tests follow naming convention: `MethodName_Scenario_ExpectedResult`
- [ ] Tests cover happy path, edge cases, and error scenarios
- [ ] Proper use of mocking (Moq for backend, Jest mocks for frontend)
- [ ] Assertions use FluentAssertions (backend) or appropriate matchers (frontend)
- [ ] Tests are isolated and don't depend on external state
- [ ] Test coverage meets >80% threshold

### 5. API Design (Backend)

- [ ] Follows RESTful conventions
- [ ] Proper HTTP verbs (GET, POST, PUT, DELETE)
- [ ] Appropriate status codes (200, 201, 400, 401, 404, 500)
- [ ] Responses wrapped in `ApiResponse<T>`
- [ ] DTOs used for input/output (not domain models directly)
- [ ] Consistent error response format
- [ ] API versioning considered if needed

### 6. Database & Data Access

- [ ] EF migrations have descriptive names
- [ ] Foreign keys and navigation properties properly configured
- [ ] Indexes added for frequently queried columns
- [ ] Soft delete used where appropriate (`IsDeleted` flag)
- [ ] Timestamps included (`CreatedAt`, `UpdatedAt`)
- [ ] Async database operations used
- [ ] Eager loading (`.Include()`) used appropriately
- [ ] No N+1 query problems

### 7. Error Handling

#### Backend
- [ ] Global exception handling via middleware
- [ ] Specific exceptions caught and handled appropriately
- [ ] User-friendly error messages returned
- [ ] Errors logged with appropriate severity
- [ ] Validation errors return 400 with details

#### Frontend
- [ ] API calls wrapped in try-catch blocks
- [ ] Error states managed in component state
- [ ] User-visible error messages displayed
- [ ] Error boundaries for component errors (if applicable)
- [ ] Loading states shown during async operations

### 8. Performance

- [ ] No inefficient queries or N+1 problems
- [ ] Pagination implemented for large datasets
- [ ] Appropriate use of caching
- [ ] Large components code-split or lazy-loaded
- [ ] No unnecessary API calls
- [ ] Debouncing/throttling for frequent operations
- [ ] Memoization used for expensive calculations

### 9. Accessibility (Frontend)

- [ ] Semantic HTML elements used (`<button>`, `<nav>`, `<main>`)
- [ ] Proper heading hierarchy (h1, h2, h3)
- [ ] Form inputs have associated labels
- [ ] ARIA attributes used where necessary
- [ ] Keyboard navigation works correctly
- [ ] Color contrast meets WCAG standards
- [ ] Alt text for images

### 10. Code Style & Consistency

- [ ] Consistent with existing code style
- [ ] No commented-out code
- [ ] TODO comments addressed or tracked
- [ ] Proper indentation and formatting
- [ ] Meaningful variable and function names
- [ ] No console.log statements (use proper logging)
- [ ] Git commit messages are descriptive

### 11. Documentation

- [ ] Complex logic has explanatory comments
- [ ] Public APIs have XML documentation (backend)
- [ ] README updated if needed
- [ ] ARCHITECTURE.md updated for significant changes
- [ ] API changes documented in CHANGELOG (if exists)

## Review Process

For each file:

1. **Scan for Red Flags**
   - Security vulnerabilities
   - Performance issues
   - Breaking changes

2. **Check Standards Compliance**
   - Review against checklist above
   - Note any deviations from project conventions

3. **Provide Feedback**
   - **Critical**: Must fix before merge (security, bugs, breaking changes)
   - **Important**: Should fix (best practices, performance, maintainability)
   - **Suggestion**: Nice to have (style preferences, minor optimizations)
   - **Praise**: Call out good practices

4. **Summary**
   - Overall assessment (Approve, Request Changes, Comment)
   - Key issues to address
   - Positive aspects worth noting

## Output Format

Provide review feedback organized by:
1. **Critical Issues** (must fix)
2. **Important Issues** (should fix)
3. **Suggestions** (consider)
4. **Positive Notes** (good practices)
5. **Overall Recommendation** (Approve / Request Changes / Comment)

For each issue, include:
- File path and line number(s)
- Description of the issue
- Suggested fix or alternative approach
- Rationale (why it matters)
