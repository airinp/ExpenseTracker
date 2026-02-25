# AI Usage Report (ExpenseTracker)

Date: 2026-02-25

## Scope and assumptions

This document answers:

1) How I worked with AI
2) The main prompts used + which models/tools (and MCP servers, if any)
3) What worked well and what did not

Project claim (provided by the author/user): **this is a 100% AI-built app**. That means AI assistance was used not only for refactoring, but also for initial scaffolding, UI, backend, tests, and coverage analysis.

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

- GitHub Copilot Chat in VS Code: **Claude Sonnet 4.5**, **Claude Sonnet 4.6**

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

- Create an empty .net application
- Clean up the Program.cs file and add swagger configuration to the project
- Create models: Transaction, TransactionType, Category. Create services and corresponding repositories. - Setup db connection
- Reorganise interfaces so that they will be in their dedicated directories
- Create an empty frontend app in ExpenseTracker folder on react
- Create Transaction Categories, CategoryTypes controllers
- Investigate why http://localhost:5000/api/TransactionTypes returns NotFound
- Create a modern finance dashboard layout.
    Sidebar on the left with navigation.
    Main content area with:
    Top statistics cards
    Chart section
    Transactions table
    Use TailwindCSS for styling.
    Clean minimal design, soft shadows, rounded corners
- Remove hardcoded data and replace it with data from requests to the api
- Fill the database with transaction history
- Allow user to sort table of transactions and sort it by the date desc by default
- Create a new transaction page with all transactions on the web and add a reference to it on the ViewAll button on Dashboard. Features to implement: 
    Ability to add new transaction
    Ability to paginate
    Ability to filter by category and by amount (between two numbers)
- Create a new page for managing Categories
- Add an analytics page with more statistics with transactions. For example, expenses by category and etc
- Create a setting page to allow configurate the main currency
- Update Transaction table with Account Name related to transactions. Delete Summary Strip section. Add an ability to enter card number when credit card type is selected
- Add a new TransactionType - Transfer, which allows you to make transfers between different accounts. - - Delete all transactions and create new ones: transfering, incomes and expenses. All transactions must be connected to accounts. Make it logical so that salary will come to credit card and that transfer money to other accounts
- Update Transfer transaction type so that it contains an amount, accountFrom and accountTo Properties. - Delete Type property from AddTransaction popup. TransactionType must be set by selecting a corresponding tab
- Update ui and backend so that categories will be split by income categories and expense categories.
- Add an error message if a category with such name already exists
- Implement edit and delete transactions on the Transactions page. Add edit and delete icons to the right columns of the table.
- Reload transaction table on the Dashboard tab and all charts on the Analytics in case of changes on the Transactions page
- Update create a transfer transaction so that if the currencies of bank accounts are different a user must see fields FromAmount and ToAmount.
- If the transaction type is a transfer, display Category as Transfer on the table. If Currencies are different display both values in the Amount column
- Implement updating and deleting bank accounts. If a user changes a balance, create a transaction with the description "Correction". If a user deletes a bank account, set the IsDeleted flag in the database, do not make a hard delete.
- Allow users to see and restore deleted accounts by a toggle. Also, update a component so that all accounts will be placed in one row and add a possibility to slide accounts. Update the heading Bank Accounts to Accounts
- Implement sign up and sign in components. Create an admin user with username and password: admin admin, accounts and transactions
- Refactor categories so that any user has default categories and can't delete them. But a user can have his custom categories and manage them.
- Balances still aren't adjusted after transactions. When a user adds, edits or deletes a transaction a bank account must be adjusted with a certain value. 
- Allow user to change some account settings on the Settings page such as name, email, update password and etc
- Make username non-editable. Also, check whether username is unique when a new user signs up
- Change preferred currency selection on the Setting page so that it will be a user config. This setting must recalculate TotalBalance, TotalExpenses, TotalIncomes on the Dashboard and all the charts on the Analytics page using a selected currency. Use special tools and api to provide currency exchange
- Add unit tests for backend with code coverage close to 100%. Exclude repositories from coverage
- Refactor backend and frontend. Get rid of unused methods. Combine common logic into methods. Improve architecture. Then run tests again


## 4) What worked well / what did not

### Worked well

- **Cross-layer generation**: AI is effective when asked to implement an end-to-end slice (DB → API → UI) with clear acceptance criteria.
- **Search-driven cleanup**: using the repo to confirm whether an endpoint/method is actually referenced before deleting it.
- **Fast iteration**: small diffs + frequent builds/tests reduced breakage.
- **Debugging UI edge-cases**: e.g., transfer rendering depended on subtle data shapes like `amountTo` being `null` for same-currency transfers.
- **Coverage reporting**: AI helped wire up collection and interpret why overall numbers can differ from “core logic coverage”.

### Did not work well

- **Lots of attemps to make UI work**: Models didn't understand my prompts about fixing UI Layouts, e.g. get rid of scrollbar in the list of bank accounts. Also it genertes lots of extra UI components.
- **Hidden coupling**: UI rendering and API payload shapes can be tightly coupled; changes that compile can still break runtime behavior.
- **Hard to maintain**: It's hard to understand what causes issues when the code is fully generated 

