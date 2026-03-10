---
title: Create Database Migration
description: Generate Entity Framework Core migration for database schema changes
variables:
  - name: migration_name
    description: Descriptive name for the migration (e.g., AddBudgetTracking, UpdateUserSchema)
    required: true
  - name: changes_description
    description: Description of database changes being made
    required: false
---

# Create Database Migration: {{ migration_name }}

Generate an Entity Framework Core migration for the following changes:
{{ changes_description }}

## Pre-Migration Checklist

Before creating a migration, verify:
- [ ] Model classes updated with proper attributes
- [ ] Navigation properties defined
- [ ] Foreign key properties included
- [ ] DbSet added to AppDbContext (if new entity)
- [ ] Any required indexes identified
- [ ] Default values considered
- [ ] Nullable vs non-nullable fields decided

## Migration Creation Process

### Step 1: Review Model Changes

Ensure your model follows the standard pattern:

```csharp
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ExpenseTracker.Api.Models;

public class {{ entity_name }}
{
    [Key]
    public int Id { get; set; }
    
    [Required]
    [StringLength(200)]
    public string Name { get; set; } = string.Empty;
    
    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }
    
    // Foreign key
    [Required]
    public int UserId { get; set; }
    
    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }
    
    // Audit fields
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; } = false;
}
```

### Step 2: Update AppDbContext

Add DbSet for new entity:

```csharp
public class AppDbContext : DbContext
{
    // Existing DbSets...
    
    public DbSet<{{ entity_name }}> {{ entity_name }}s { get; set; }
    
    // Configure relationships if needed
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        
        modelBuilder.Entity<{{ entity_name }}>()
            .HasOne(e => e.User)
            .WithMany()
            .HasForeignKey(e => e.UserId)
            .OnDelete(DeleteBehavior.Restrict);
            
        // Add indexes
        modelBuilder.Entity<{{ entity_name }}>()
            .HasIndex(e => e.UserId);
            
        modelBuilder.Entity<{{ entity_name }}>()
            .HasIndex(e => new { e.UserId, e.CreatedAt });
    }
}
```

### Step 3: Create Migration

Run the migration command:

```bash
# From project root
dotnet ef migrations add {{ migration_name }} --project ExpenseTracker.Api

# If in different directory
cd ExpenseTracker.Api
dotnet ef migrations add {{ migration_name }}
```

**Migration Naming Conventions**:
- Use PascalCase
- Start with action verb: Add, Update, Remove, Create
- Be descriptive: `AddBudgetTracking`, not `Migration1`
- Examples:
  - `AddUserProfileFields`
  - `AddBudgetTable`
  - `UpdateTransactionSchema`
  - `RemoveObsoleteFields`
  - `AddCategoryTypeEnum`
  - `CreateIndexOnTransactionDate`

### Step 4: Review Generated Migration

Check the generated files in `Migrations/`:
- `{Timestamp}_{{ migration_name }}.cs` - The migration
- `{Timestamp}_{{ migration_name }}.Designer.cs` - Metadata

**Review the migration carefully**:

```csharp
public partial class {{ migration_name }} : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Verify table creation
        migrationBuilder.CreateTable(
            name: "{{ entity_name }}s",
            columns: table => new
            {
                Id = table.Column<int>(nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Name = table.Column<string>(maxLength: 200, nullable: false),
                Amount = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                UserId = table.Column<int>(nullable: false),
                CreatedAt = table.Column<DateTime>(nullable: false),
                UpdatedAt = table.Column<DateTime>(nullable: true),
                IsDeleted = table.Column<bool>(nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_{{ entity_name }}s", x => x.Id);
                table.ForeignKey(
                    name: "FK_{{ entity_name }}s_Users_UserId",
                    column: x => x.UserId,
                    principalTable: "Users",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        // Verify indexes
        migrationBuilder.CreateIndex(
            name: "IX_{{ entity_name }}s_UserId",
            table: "{{ entity_name }}s",
            column: "UserId");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // Verify rollback logic
        migrationBuilder.DropTable(
            name: "{{ entity_name }}s");
    }
}
```

**Check for**:
- [ ] Column types are correct (decimal(18,2), varchar, etc.)
- [ ] Nullable vs non-nullable matches intent
- [ ] Foreign keys defined correctly
- [ ] Indexes created on frequently queried columns
- [ ] Default values set if needed
- [ ] Down() method can properly rollback

### Step 5: Customize Migration (if needed)

You may need to manually edit for:

**Default values**:
```csharp
migrationBuilder.AddColumn<bool>(
    name: "IsActive",
    table: "Users",
    nullable: false,
    defaultValue: true);
```

**Data migration**:
```csharp
protected override void Up(MigrationBuilder migrationBuilder)
{
    // Schema changes first
    migrationBuilder.AddColumn<string>(
        name: "Status",
        table: "Transactions",
        nullable: true);
    
    // Then data migration
    migrationBuilder.Sql(
        "UPDATE Transactions SET Status = 'Completed' WHERE Status IS NULL");
    
    // Finally make non-nullable if needed
    migrationBuilder.AlterColumn<string>(
        name: "Status",
        table: "Transactions",
        nullable: false);
}
```

**Complex relationships**:
```csharp
// Many-to-many with join table
migrationBuilder.CreateTable(
    name: "CategoryTags",
    columns: table => new
    {
        CategoryId = table.Column<int>(nullable: false),
        TagId = table.Column<int>(nullable: false)
    },
    constraints: table =>
    {
        table.PrimaryKey("PK_CategoryTags", x => new { x.CategoryId, x.TagId });
        table.ForeignKey(
            name: "FK_CategoryTags_Categories_CategoryId",
            column: x => x.CategoryId,
            principalTable: "Categories",
            principalColumn: "Id",
            onDelete: ReferentialAction.Cascade);
        table.ForeignKey(
            name: "FK_CategoryTags_Tags_TagId",
            column: x => x.TagId,
            principalTable: "Tags",
            principalColumn: "Id",
            onDelete: ReferentialAction.Cascade);
    });
```

**Seed data**:
```csharp
protected override void Up(MigrationBuilder migrationBuilder)
{
    // Create table first
    migrationBuilder.CreateTable(/* ... */);
    
    // Seed initial data
    migrationBuilder.InsertData(
        table: "Categories",
        columns: new[] { "Name", "Type", "IsDefault", "UserId" },
        values: new object[,]
        {
            { "Food & Dining", "Expense", true, 0 },
            { "Transportation", "Expense", true, 0 },
            { "Salary", "Income", true, 0 }
        });
}
```

### Step 6: Apply Migration

**Test locally first**:
```bash
# Apply migration
dotnet ef database update --project ExpenseTracker.Api

# Verify database schema in SQL Server Management Studio or similar
```

**Check database**:
- Tables created correctly
- Columns have right types and constraints
- Foreign keys exist
- Indexes created
- Data migrated (if applicable)

### Step 7: Test Rollback

**Critical**: Ensure migration can be rolled back:

```bash
# Rollback to previous migration
dotnet ef database update PreviousMigrationName --project ExpenseTracker.Api

# Reapply
dotnet ef database update --project ExpenseTracker.Api
```

If rollback fails, fix the `Down()` method.

## Common Migration Scenarios

### Adding a New Table
```bash
dotnet ef migrations add AddBudgetsTable
```

### Adding Column to Existing Table
```bash
dotnet ef migrations add AddNotesToTransactions
```

### Modifying Column Type
```bash
dotnet ef migrations add UpdateAmountPrecision
```

### Adding Foreign Key Relationship
```bash
dotnet ef migrations add AddTransactionCategoryRelationship
```

### Creating Index
```bash
dotnet ef migrations add AddIndexOnTransactionDate
```

### Renaming Column
```bash
# Manually edit migration to avoid data loss
migrationBuilder.RenameColumn(
    name: "OldName",
    table: "TableName",
    newName: "NewName");
```

## Migration Best Practices

### Naming
- ✅ `AddUserProfilePicture`
- ✅ `UpdateTransactionAmountType`
- ❌ `Migration1`
- ❌ `Changes`
- ❌ `Update`

### Safety
- Always review generated migration before applying
- Test locally before deploying
- Have rollback plan
- Keep migrations small and focused
- Don't modify existing migrations after deployment

### Performance
- Add indexes for foreign keys
- Add indexes for frequently filtered columns
- Consider composite indexes for common queries
- Be careful with migrations on large tables

### Data Integrity
- Use appropriate delete behaviors (Cascade, Restrict, SetNull)
- Set default values for non-nullable columns
- Validate data migration scripts
- Consider constraints (unique, check)

## Troubleshooting

### Migration Conflicts
```bash
# If migration fails due to conflicts
dotnet ef migrations remove --project ExpenseTracker.Api
# Fix conflicts, then recreate
dotnet ef migrations add {{ migration_name }} --project ExpenseTracker.Api
```

### Rebuild Database (Development Only)
```bash
dotnet ef database drop --project ExpenseTracker.Api
dotnet ef database update --project ExpenseTracker.Api
```

### View Generated SQL
```bash
dotnet ef migrations script --project ExpenseTracker.Api
# Outputs SQL for all migrations
```

### Migration Command Not Found
```bash
# Install EF Core tools
dotnet tool install --global dotnet-ef

# Or update
dotnet tool update --global dotnet-ef
```

## Post-Migration Steps

After successful migration:

1. **Update Repository** (if new entity):
```csharp
public interface I{{ entity_name }}Repository : IRepository<{{ entity_name }}>
{
    Task<IEnumerable<{{ entity_name }}>> GetAllByUserAsync(int userId);
}
```

2. **Update Service** (if new entity):
```csharp
public interface I{{ entity_name }}Service
{
    Task<IEnumerable<{{ entity_name }}>> GetAllByUserAsync(int userId);
}
```

3. **Register in Program.cs**:
```csharp
builder.Services.AddScoped<I{{ entity_name }}Repository, {{ entity_name }}Repository>();
builder.Services.AddScoped<I{{ entity_name }}Service, {{ entity_name }}Service>();
```

4. **Create Controller** (if new API endpoint)

5. **Update Tests**

6. **Update Documentation**

## Output

Provide:
1. Complete migration command
2. Review of generated migration files
3. Any manual customizations needed
4. Testing steps
5. Rollback verification
6. Follow-up tasks (repositories, services, etc.)
