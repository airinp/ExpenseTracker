using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using ExpenseTracker.Api.Data;
using ExpenseTracker.Api.Repositories;
using ExpenseTracker.Api.Repositories.Interfaces;
using ExpenseTracker.Api.Services;
using ExpenseTracker.Api.Services.Interfaces;
using ExpenseTracker.Api.Middleware;
using ExpenseTracker.Api.Models;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddOpenApi();
builder.Services.AddSwaggerGen();

// Configure CORS for React
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactPolicy", policyBuilder =>
    {
        var allowedOrigins = builder.Configuration
            .GetSection("AllowedOrigins")
            .Get<string[]>() ?? new[] { "http://localhost:3000" };
        
        policyBuilder
            .WithOrigins(allowedOrigins)
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials();
    });
});

// Configure Database
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// Register Repositories
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<ITransactionRepository, TransactionRepository>();
builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();
builder.Services.AddScoped<ITransactionTypeRepository, TransactionTypeRepository>();
builder.Services.AddScoped<IBankAccountRepository, BankAccountRepository>();
builder.Services.AddScoped<ITransactionPlanRepository, TransactionPlanRepository>();

// Register Services
builder.Services.AddScoped<ITransactionService, TransactionService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<ITransactionTypeService, TransactionTypeService>();
builder.Services.AddScoped<IBankAccountService, BankAccountService>();
builder.Services.AddScoped<ITransactionPlanService, TransactionPlanService>();

// Configure JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtSettings["SecretKey"]!))
    };
});

builder.Services.AddControllers()
    .AddJsonOptions(opts =>
        opts.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);

var app = builder.Build();

// Apply migrations and seed the database
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var context = services.GetRequiredService<AppDbContext>();
    
    try
    {
        // Apply any pending migrations
        await context.Database.MigrateAsync();
        
        // Seed the database
        await SeedDatabase(context);
    }
    catch (Exception ex)
    {
        var logger = services.GetRequiredService<ILogger<Program>>();
        logger.LogError(ex, "An error occurred while seeding the database.");
    }
}

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
    app.MapOpenApi();
}

// Enable CORS
app.UseCors("ReactPolicy");

app.UseMiddleware<ErrorHandlingMiddleware>();

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Seed Database Method
async Task SeedDatabase(AppDbContext context)
{
    // ── Admin user ──────────────────────────────────────────────────────────
    if (!context.Users.Any(u => u.Username == "admin"))
    {
        context.Users.Add(new User
        {
            Username = "admin",
            Email = "admin@expensetracker.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin"),
            Role = "Admin"
        });
        await context.SaveChangesAsync();
    }

    var adminUser = context.Users.First(u => u.Username == "admin");

    // Fix up any existing categories seeded before IsSystem column was added
    var categoriesWithoutSystem = context.Categories.Where(c => !c.IsSystem && c.UserId == null).ToList();
    if (categoriesWithoutSystem.Any())
    {
        foreach (var c in categoriesWithoutSystem) c.IsSystem = true;
        await context.SaveChangesAsync();
    }

    // Fix up any existing bank accounts that were seeded before UserId column was added
    var accountsWithoutUser = context.BankAccounts.Where(b => b.UserId == null).ToList();
    if (accountsWithoutUser.Any())
    {
        foreach (var a in accountsWithoutUser) a.UserId = adminUser.Id;
        await context.SaveChangesAsync();
    }

    // Skip if bank accounts already seeded
    if (context.BankAccounts.Any()) return;

    try
    {
        // Clear old transactions if upgrading
        if (context.Transactions.Any())
        {
            context.Transactions.RemoveRange(context.Transactions);
            await context.SaveChangesAsync();
        }

        // ── Transaction Types ───────────────────────────────────────────────
        var expenseType  = context.TransactionTypes.FirstOrDefault(t => t.Name == "Expense")
            ?? new TransactionType { Name = "Expense",  Description = "Money spent" };
        var incomeType   = context.TransactionTypes.FirstOrDefault(t => t.Name == "Income")
            ?? new TransactionType { Name = "Income",   Description = "Money received" };
        var transferType = context.TransactionTypes.FirstOrDefault(t => t.Name == "Transfer")
            ?? new TransactionType { Name = "Transfer", Description = "Money moved between accounts" };

        if (expenseType.Id  == 0) context.TransactionTypes.Add(expenseType);
        if (incomeType.Id   == 0) context.TransactionTypes.Add(incomeType);
        if (transferType.Id == 0) context.TransactionTypes.Add(transferType);
        await context.SaveChangesAsync();

        // ── Categories ──────────────────────────────────────────────────────
        if (!context.Categories.Any())
        {
            context.Categories.AddRange(
                new Category { Name = "Groceries",      Description = "Food and grocery shopping",     Icon = "🛒", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Dining",         Description = "Restaurants and food delivery", Icon = "🍽️", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Transportation", Description = "Gas, transit, rideshare",        Icon = "🚗", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Utilities",      Description = "Electricity, water, internet",  Icon = "💡", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Entertainment",  Description = "Movies, games, subscriptions",  Icon = "🎮", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Healthcare",     Description = "Medical and pharmacy",           Icon = "🏥", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Salary",         Description = "Monthly employment income",     Icon = "💰", CategoryType = "Income",   IsSystem = true },
                new Category { Name = "Freelance",      Description = "Side projects and consulting",  Icon = "💻", CategoryType = "Income",   IsSystem = true },
                new Category { Name = "Shopping",       Description = "Clothes and general retail",    Icon = "👕", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Fitness",        Description = "Gym and sports",                Icon = "💪", CategoryType = "Expense",  IsSystem = true },
                new Category { Name = "Transfer",       Description = "Account-to-account transfer",   Icon = "🔄", CategoryType = "Transfer", IsSystem = true }
            );
            await context.SaveChangesAsync();
        }

        var cats        = context.Categories.ToList();
        var catGroceries      = cats.First(c => c.Name == "Groceries");
        var catDining         = cats.First(c => c.Name == "Dining");
        var catTransport      = cats.First(c => c.Name == "Transportation");
        var catUtilities      = cats.First(c => c.Name == "Utilities");
        var catEntertainment  = cats.First(c => c.Name == "Entertainment");
        var catHealthcare     = cats.First(c => c.Name == "Healthcare");
        var catSalary         = cats.First(c => c.Name == "Salary");
        var catFreelance      = cats.First(c => c.Name == "Freelance");
        var catShopping       = cats.First(c => c.Name == "Shopping");
        var catFitness        = cats.First(c => c.Name == "Fitness");
        var catTransfer       = cats.First(c => c.Name == "Transfer");

        // ── Bank Accounts ───────────────────────────────────────────────────
        var checking = new BankAccount
        {
            Name = "Main Checking",    Type = "Checking",   Currency = "USD",
            Balance = 8450.00m,        Color = "#3B82F6",   Icon = "🏦",
            Description = "Primary everyday checking account", UserId = adminUser.Id
        };
        var savings = new BankAccount
        {
            Name = "Savings Account",  Type = "Savings",    Currency = "USD",
            Balance = 18700.00m,       Color = "#10B981",   Icon = "💰",
            Description = "Emergency fund and long-term savings", UserId = adminUser.Id
        };
        var visa = new BankAccount
        {
            Name = "Visa Credit Card", Type = "CreditCard", Currency = "USD",
            Balance = -450.00m,        Color = "#EF4444",   Icon = "💳",
            Description = "Visa Platinum credit card", CardNumber = "4291", UserId = adminUser.Id
        };
        var cashWallet = new BankAccount
        {
            Name = "Cash Wallet",      Type = "Cash",       Currency = "USD",
            Balance = 320.00m,         Color = "#F59E0B",   Icon = "💵",
            Description = "Physical cash on hand", UserId = adminUser.Id
        };

        context.BankAccounts.AddRange(checking, savings, visa, cashWallet);
        await context.SaveChangesAsync();

        // ── Transactions ────────────────────────────────────────────────────
        // Helper: easy date shorthand
        DateTime D(int monthsAgo, int day) => new DateTime(DateTime.Now.AddMonths(-monthsAgo).Year,
                                                             DateTime.Now.AddMonths(-monthsAgo).Month, day);

        var transactions = new List<Transaction>
        {
            // ═══════════════════════════════════════════════════════
            // MONTH -2  (salary arrives → checking, then distributed)
            // ═══════════════════════════════════════════════════════
            // Income
            new Transaction { Description = "Salary – December",      Amount =  5000.00m, TransactionDate = D(2,  1), Category = catSalary,        TransactionType = incomeType,   BankAccount = checking },
            new Transaction { Description = "Freelance Project",       Amount =  1200.00m, TransactionDate = D(2,  5), Category = catFreelance,     TransactionType = incomeType,   BankAccount = checking },

            // Transfers
            new Transaction { Description = "Transfer → Savings",      Amount =  1000.00m, TransactionDate = D(2,  3), Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = savings    },
            new Transaction { Description = "Transfer → Cash Wallet",  Amount =   300.00m, TransactionDate = D(2,  3), Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = cashWallet  },
            new Transaction { Description = "Visa Card Payment",       Amount =  1500.00m, TransactionDate = D(2,  4), Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = visa        },

            // Expenses – Visa (groceries, dining, subscriptions)
            new Transaction { Description = "Whole Foods",             Amount =  -125.50m, TransactionDate = D(2,  8), Category = catGroceries,     TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Olive Garden",            Amount =   -85.50m, TransactionDate = D(2, 14), Category = catDining,        TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Netflix Subscription",    Amount =   -15.99m, TransactionDate = D(2, 15), Category = catEntertainment, TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "H&M Shopping",            Amount =   -99.00m, TransactionDate = D(2, 20), Category = catShopping,      TransactionType = expenseType,  BankAccount = visa     },

            // Expenses – Checking (bills, gas)
            new Transaction { Description = "Electric Bill",           Amount =  -145.00m, TransactionDate = D(2, 10), Category = catUtilities,     TransactionType = expenseType,  BankAccount = checking },
            new Transaction { Description = "Internet Bill",           Amount =   -80.00m, TransactionDate = D(2, 15), Category = catUtilities,     TransactionType = expenseType,  BankAccount = checking },
            new Transaction { Description = "Gas Station",             Amount =   -55.00m, TransactionDate = D(2, 18), Category = catTransport,     TransactionType = expenseType,  BankAccount = checking },
            new Transaction { Description = "Gym Membership",          Amount =   -60.00m, TransactionDate = D(2, 20), Category = catFitness,       TransactionType = expenseType,  BankAccount = checking },

            // Expenses – Cash (small daily purchases)
            new Transaction { Description = "Farmer's Market",         Amount =   -45.75m, TransactionDate = D(2,  9), Category = catGroceries,     TransactionType = expenseType,  BankAccount = cashWallet },
            new Transaction { Description = "Coffee Shop",             Amount =    -8.50m, TransactionDate = D(2, 16), Category = catDining,        TransactionType = expenseType,  BankAccount = cashWallet },
            new Transaction { Description = "Street Food",             Amount =   -12.00m, TransactionDate = D(2, 22), Category = catDining,        TransactionType = expenseType,  BankAccount = cashWallet },

            // ═══════════════════════════════════════════════════════
            // MONTH -1
            // ═══════════════════════════════════════════════════════
            new Transaction { Description = "Salary – January",        Amount =  5000.00m, TransactionDate = D(1,  1), Category = catSalary,        TransactionType = incomeType,   BankAccount = checking },
            new Transaction { Description = "Freelance Consulting",    Amount =   800.00m, TransactionDate = D(1,  6), Category = catFreelance,     TransactionType = incomeType,   BankAccount = checking },

            new Transaction { Description = "Transfer → Savings",      Amount =  1000.00m, TransactionDate = D(1,  2), Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = savings    },
            new Transaction { Description = "Transfer → Cash Wallet",  Amount =   250.00m, TransactionDate = D(1,  2), Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = cashWallet  },
            new Transaction { Description = "Visa Card Payment",       Amount =  1200.00m, TransactionDate = D(1,  3), Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = visa        },

            new Transaction { Description = "Costco Groceries",        Amount =  -135.80m, TransactionDate = D(1,  7), Category = catGroceries,     TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Japanese Restaurant",     Amount =   -72.50m, TransactionDate = D(1, 12), Category = catDining,        TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Spotify Premium",         Amount =    -9.99m, TransactionDate = D(1, 15), Category = catEntertainment, TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Amazon Shopping",         Amount =  -299.99m, TransactionDate = D(1, 17), Category = catShopping,      TransactionType = expenseType,  BankAccount = visa     },

            new Transaction { Description = "Water Bill",              Amount =   -55.00m, TransactionDate = D(1, 10), Category = catUtilities,     TransactionType = expenseType,  BankAccount = checking },
            new Transaction { Description = "Uber Rides",              Amount =   -65.40m, TransactionDate = D(1, 20), Category = catTransport,     TransactionType = expenseType,  BankAccount = checking },
            new Transaction { Description = "Doctor Visit",            Amount =  -150.00m, TransactionDate = D(1, 22), Category = catHealthcare,    TransactionType = expenseType,  BankAccount = checking },

            new Transaction { Description = "Supermarket",             Amount =   -52.30m, TransactionDate = D(1,  8), Category = catGroceries,     TransactionType = expenseType,  BankAccount = cashWallet },
            new Transaction { Description = "Taxi",                    Amount =   -18.00m, TransactionDate = D(1, 19), Category = catTransport,     TransactionType = expenseType,  BankAccount = cashWallet },
            new Transaction { Description = "Lunch",                   Amount =   -14.50m, TransactionDate = D(1, 25), Category = catDining,        TransactionType = expenseType,  BankAccount = cashWallet },

            // ═══════════════════════════════════════════════════════
            // CURRENT MONTH
            // ═══════════════════════════════════════════════════════
            new Transaction { Description = "Salary – February",       Amount =  5000.00m, TransactionDate = DateTime.Now.AddDays(-10), Category = catSalary,    TransactionType = incomeType,   BankAccount = checking },

            new Transaction { Description = "Transfer → Savings",      Amount =   500.00m, TransactionDate = DateTime.Now.AddDays(-9),  Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = savings    },
            new Transaction { Description = "Transfer → Cash Wallet",  Amount =   200.00m, TransactionDate = DateTime.Now.AddDays(-9),  Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = cashWallet  },
            new Transaction { Description = "Visa Card Payment",       Amount =   800.00m, TransactionDate = DateTime.Now.AddDays(-8),  Category = catTransfer, TransactionType = transferType, AccountFrom = checking, AccountTo = visa        },

            new Transaction { Description = "Whole Foods",             Amount =  -155.50m, TransactionDate = DateTime.Now.AddDays(-6),  Category = catGroceries, TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Amazon Purchase",         Amount =   -42.99m, TransactionDate = DateTime.Now.AddDays(-3),  Category = catShopping,  TransactionType = expenseType,  BankAccount = visa     },
            new Transaction { Description = "Internet Bill",           Amount =   -80.00m, TransactionDate = DateTime.Now.AddDays(-2),  Category = catUtilities, TransactionType = expenseType,  BankAccount = checking },
            new Transaction { Description = "Coffee Shop",             Amount =    -8.50m, TransactionDate = DateTime.Now.AddDays(-1),  Category = catDining,    TransactionType = expenseType,  BankAccount = cashWallet },
        };

        context.Transactions.AddRange(transactions);
        await context.SaveChangesAsync();
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error seeding database: {ex.Message}");
        throw;
    }
}

app.Run();
