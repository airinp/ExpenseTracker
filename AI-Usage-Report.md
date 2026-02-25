# AI Usage Report (ExpenseTracker)

Date: 2026-02-25

## Scope and assumptions

This document answers:

1) How I worked with AI
2) The main prompts used + which models/tools (and MCP servers, if any)
3) What worked well and what did not

Project claim (provided by the author/user): **this is a 100% AI-built app**. That means AI assistance was used not only for refactoring, but also for initial scaffolding, UI, backend, tests, and coverage analysis.

Evidence sources used to write this report:

- The Copilot Chat context available in this session (conversation summary + tool outputs).
- Repository artifacts (API project, React app, tests, migrations, seed logic, coverage outputs).

Transcript limitation: I cannot automatically access your full historical Copilot/ChatGPT conversations unless you export/paste them into the workspace. When a prompt is not present in the available transcript, it is labeled as **example/reconstructed**.

## 1) How I worked with AI

The AI-first development loop used for this project looked like this:

- **Scaffold**: generate initial solution structure (API + web UI + tests) and fill in baseline plumbing (routing, auth wiring, data access, UI pages).
- **Implement features in slices**: describe the feature in plain language, have the AI draft code across layers (DB model → API endpoint → UI call → UI rendering), then iterate.
- **Refactor/cleanup**: ask the AI to consolidate duplicated logic, remove unused endpoints/methods, and keep behavior stable.
- **Validate continuously**:
   - API: `dotnet build`, `dotnet test`, `dotnet ef database update`
   - Web: `npm run build` (and typically `npm test`/`npm start` during UI work)
- **Diagnose regressions**: use AI to trace symptoms back through request/response payloads, EF model state, and UI conditionals.
- **Measure quality**: generate and interpret code coverage reports to understand what is (and is not) being tested.

In practice, the human role was: define intent, review diffs, run commands, verify behavior, and decide what to keep/remove.

## 2) Models, tools, and (lack of) MCP

### Models

- GitHub Copilot Chat in VS Code: **GPT-5.2**
- ChatGPT (separate from Copilot): used per project statement, but the exact model/version is **not recorded in this repo** (if you tell me the model, I can update this section).

### MCP servers / external agents

- None used.

### Tooling used

Backend (.NET / EF Core):

- .NET SDK + ASP.NET Core API (`net10.0`)
- EF Core migrations + update: `dotnet ef database update`
- Unit tests: xUnit + Moq + FluentAssertions + EFCore InMemory

Frontend (React):

- React app bootstrapped via Create React App (see `expense-tracker-web/README.md`)
- Build scripts: `npm run build`
- UI libs: axios (API calls), react-router-dom (routing), recharts (charts)

Coverage:

- `dotnet test --collect:"XPlat Code Coverage"` (coverlet collector)
- `reportgenerator` to produce TextSummary/HTML

## 3) Main prompts used

### Prompts recorded in the available Copilot chat context

- “Refactor backend and frontend. Get rid of unused methods. Combine common logic into methods. Improve architecture. Then run tests again.”
- “I get now Compiled with problems” → ESLint `CURRENCIES is not defined`
- “Transfer transaction stopped updating account balances” (later corrected: transfers were OK)
- “Transfers look good. But if we transfer between accounts with the same currency there's no currency symbol near amount”
- “does anyone calls this endpoint?” (transaction type create)
- “Find all endpoints which not colled by UI and delete them”
- “Delete unused methods from backend”
- “Check all models and delete ones that never used”
- “check test coverage”

### Example/reconstructed prompts (typical for a 100% AI-built project)

These represent the kind of prompts normally used to generate the current repo structure (React CRA app, ASP.NET Core API, xUnit tests, EF Core migrations). They are included because you indicated **all of this was AI-created**, but the original prompts are not available in the current transcript.

- “Create an ASP.NET Core Web API with EF Core (SQL Server), JWT auth, Swagger, and layered architecture (controllers/services/repositories).”
- “Design entities for User, BankAccount, Transaction, Category, TransactionType; include transfers between accounts and multi-currency support.”
- “Generate EF Core migrations and seed data (admin user, transaction types, categories, sample accounts/transactions).”
- “Create a React app (Create React App) with pages for accounts, categories, transactions; use axios; add charts with recharts.”
- “Write xUnit tests with Moq/FluentAssertions for controllers and services; use EFCore InMemory where appropriate.”
- “Add code coverage collection and generate an HTML/text summary; explain why overall coverage may be low.”

## 4) What worked well / what did not

### Worked well

- **Cross-layer generation**: AI is effective when asked to implement an end-to-end slice (DB → API → UI) with clear acceptance criteria.
- **Search-driven cleanup**: using the repo to confirm whether an endpoint/method is actually referenced before deleting it.
- **Fast iteration**: small diffs + frequent builds/tests reduced breakage.
- **Debugging UI edge-cases**: e.g., transfer rendering depended on subtle data shapes like `amountTo` being `null` for same-currency transfers.
- **Coverage reporting**: AI helped wire up collection and interpret why overall numbers can differ from “core logic coverage”.

### Did not work well

- **Over-aggressive deletion risk**: “unused” is context-dependent (UI vs tests vs future features). After removals, tests and API response semantics often needed updates.
- **Hidden coupling**: UI rendering and API payload shapes can be tightly coupled; changes that compile can still break runtime behavior.
- **Model/version traceability**: without saving prompts + model versions as artifacts, it becomes hard to produce an audit-quality “which model did what” history later.

## 5) Coverage snapshot (as generated during this work)

Coverage was collected via `dotnet test --collect:"XPlat Code Coverage"` and summarized via `reportgenerator`.

- Overall (API assembly): **Line coverage ~13.6%**, **Branch coverage ~9.5%**, **Method coverage ~60.3%**.
- Controllers and services were reported as **100%** in the summary, while repositories/migrations/startup code had low/zero coverage (common when tests focus on controllers/services and avoid DB/integration tests).

## 6) “App history” signals captured from the repo

Without git history or an exported chat transcript, the most reliable “history” available is the **EF Core migrations timeline** plus the current **seed logic**.

### Schema evolution (from migration names)

The migrations in `ExpenseTracker.Api/Migrations` suggest this feature progression:

- **InitialCreate** → initial schema
- **AddBankAccounts** → introduces bank accounts
- **AddCardNumber** → adds card details to accounts
- **AddTransferAccountLinks** → adds transfer relationships (from/to accounts)
- **AddCategoryType** → categories classified by type
- **AddTransferAmountTo** → adds “amount to” to support FX/asymmetric transfers
- **MakeCategoryIdNullable** → relaxes transaction/category coupling
- **SoftDeleteBankAccount** → supports soft deletion
- **AddUsers** → introduces user accounts
- **AddUserIdToBankAccount** → scopes accounts to users
- **AddCategoryUserSystem** → distinguishes system vs user categories
- **AddPreferredCurrency** → adds a user-level currency preference

### Seed logic (from `ExpenseTracker.Api/Program.cs`)

The app seeds:

- An **admin** user
- Core **transaction types**: Expense, Income, Transfer
- **System categories** (including a Transfer category)
- Example **bank accounts** and many sample transactions

## 7) Recommendations for better AI traceability

- Save “prompt logs” into the repo (even a simple `prompts.md`) with date + model (ChatGPT model, Copilot model) for future audits.
- If you want higher overall line/branch coverage, add **integration tests** for repositories and API endpoints (a thin integration suite often boosts coverage dramatically).
