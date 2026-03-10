# Frontend Development Instructions

These instructions apply to all JavaScript/React code in the expense-tracker-web project.

## File Path Scope
This applies to files matching: `expense-tracker-web/src/**/*.{js,jsx}`

## React Component Standards

### Component Structure

**Always use functional components with hooks**:
```javascript
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { transactionService } from '../services/transactionService';
import './TransactionList.css';

const TransactionList = ({ categoryFilter, onTransactionSelect }) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, [categoryFilter]); // Dependencies specified

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await transactionService.getAll();
      setTransactions(response.data.data);
    } catch (err) {
      setError(err.message || 'Failed to load transactions');
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTransactionClick = (transaction) => {
    onTransactionClick?.(transaction);
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error} />;

  return (
    <div className="transaction-list">
      {transactions.length === 0 ? (
        <EmptyState message="No transactions found" />
      ) : (
        transactions.map(tx => (
          <TransactionItem
            key={tx.id}
            transaction={tx}
            onClick={() => handleTransactionClick(tx)}
          />
        ))
      )}
    </div>
  );
};

export default TransactionList;
```

### Naming Conventions

- **Components**: PascalCase - `TransactionList`, `StatCard`, `AccountsSection`
- **Files**: PascalCase - `TransactionList.js`, `StatCard.js`
- **Functions/Variables**: camelCase - `handleClick`, `transactionData`, `isLoading`
- **Constants**: UPPER_SNAKE_CASE - `API_BASE_URL`, `MAX_RETRIES`
- **Event Handlers**: Prefix with 'handle' - `handleSubmit`, `handleChange`, `handleDelete`
- **Callbacks**: Prefix with 'on' - `onSuccess`, `onError`, `onTransactionClick`
- **Boolean Variables**: Prefix with 'is', 'has', 'can', 'should' - `isLoading`, `hasError`, `canEdit`

### Props Handling

**Always destructure props in function parameters**:
```javascript
// ✅ GOOD
const StatCard = ({ title, value, icon, trend }) => {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icon}</div>
      <h3>{title}</h3>
      <p className="stat-value">{value}</p>
      {trend && <span className="trend">{trend}</span>}
    </div>
  );
};

// ❌ BAD
const StatCard = (props) => {
  return (
    <div className="stat-card">
      <h3>{props.title}</h3>
      <p>{props.value}</p>
    </div>
  );
};
```

**Use PropTypes or TypeScript for type checking** (optional but recommended):
```javascript
import PropTypes from 'prop-types';

StatCard.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  icon: PropTypes.node,
  trend: PropTypes.string
};
```

### State Management

**Use useState for component-local state**:
```javascript
const [formData, setFormData] = useState({
  description: '',
  amount: '',
  date: new Date().toISOString().split('T')[0]
});

const handleInputChange = (e) => {
  const { name, value } = e.target;
  setFormData(prev => ({
    ...prev,
    [name]: value
  }));
};
```

**Use Context for shared state**:
```javascript
// Use existing contexts
const { user, login, logout, isAuthenticated } = useAuth();
const { formatAmount, convertAmount, currency, setCurrency } = useCurrency();

// Don't prop-drill more than 2-3 levels
```

**Manage loading, error, and data states**:
```javascript
const [data, setData] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

// Always handle all three states in UI
if (loading) return <LoadingSpinner />;
if (error) return <ErrorMessage message={error} />;
return <DataDisplay data={data} />;
```

### useEffect Best Practices

**Always specify dependencies**:
```javascript
// ✅ GOOD - dependencies specified
useEffect(() => {
  fetchData(userId);
}, [userId]);

// ❌ BAD - missing dependencies (ESLint will warn)
useEffect(() => {
  fetchData(userId);
}, []);

// ✅ GOOD - empty array means run once on mount
useEffect(() => {
  initializeApp();
}, []);
```

**Cleanup side effects**:
```javascript
useEffect(() => {
  let isMounted = true;

  const fetchData = async () => {
    const result = await api.getData();
    if (isMounted) {
      setData(result);
    }
  };

  fetchData();

  return () => {
    isMounted = false; // Cleanup
  };
}, []);
```

**Avoid effects that run on every render**:
```javascript
// ❌ BAD - runs on every render
useEffect(() => {
  console.log(data);
});

// ✅ GOOD - runs only when data changes
useEffect(() => {
  console.log(data);
}, [data]);
```

### API Communication

**Always use service layer**:
```javascript
// services/transactionService.js
import api from './api';

export const transactionService = {
  getAll: () => api.get('/api/transactions'),
  getById: (id) => api.get(`/api/transactions/${id}`),
  create: (data) => api.post('/api/transactions', data),
  update: (id, data) => api.put(`/api/transactions/${id}`, data),
  delete: (id) => api.delete(`/api/transactions/${id}`)
};
```

**Always wrap API calls in try-catch**:
```javascript
const handleSubmit = async (e) => {
  e.preventDefault();
  
  try {
    setLoading(true);
    setError(null);
    
    const response = await transactionService.create(formData);
    
    if (response.data.success) {
      onSuccess?.(response.data.data);
      resetForm();
    }
  } catch (err) {
    setError(err.response?.data?.message || 'Failed to create transaction');
  } finally {
    setLoading(false);
  }
};
```

**Handle API response structure**:
```javascript
// API returns: { success: true, message: "...", data: {...} }
const response = await transactionService.getAll();
const transactions = response.data.data; // Access nested data
```

### Event Handlers

**Name handlers consistently**:
```javascript
const handleClick = () => { /* ... */ };
const handleSubmit = (e) => { e.preventDefault(); /* ... */ };
const handleInputChange = (e) => { /* ... */ };
const handleDelete = async (id) => { /* ... */ };
```

**Prevent default where needed**:
```javascript
const handleSubmit = (e) => {
  e.preventDefault(); // Always for forms
  // Handle submission
};

const handleLinkClick = (e) => {
  e.preventDefault(); // When programmatic navigation
  navigate('/path');
};
```

### Conditional Rendering

**Use multiple returns for readability**:
```javascript
if (!isAuthenticated) {
  return <Navigate to="/login" />;
}

if (loading) {
  return <LoadingSpinner />;
}

if (error) {
  return <ErrorMessage message={error} />;
}

return <MainContent />;
```

**Use ternary for inline conditions**:
```javascript
<button disabled={loading}>
  {loading ? 'Saving...' : 'Save'}
</button>

{showDetails ? <Details data={data} /> : <Summary data={data} />}
```

**Use && for conditional rendering**:
```javascript
{error && <ErrorMessage message={error} />}
{transactions.length > 0 && <TransactionTable data={transactions} />}
{isAdmin && <AdminPanel />}
```

### Forms

**Controlled components**:
```javascript
const [formData, setFormData] = useState({ name: '', email: '' });

<input
  type="text"
  name="name"
  value={formData.name}
  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
  required
/>
```

**Form validation**:
```javascript
const [errors, setErrors] = useState({});

const validateForm = () => {
  const newErrors = {};
  
  if (!formData.description.trim()) {
    newErrors.description = 'Description is required';
  }
  
  if (formData.amount <= 0) {
    newErrors.amount = 'Amount must be positive';
  }
  
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};

const handleSubmit = async (e) => {
  e.preventDefault();
  
  if (!validateForm()) {
    return;
  }
  
  // Submit form
};
```

### Accessibility

**Use semantic HTML**:
```javascript
// ✅ GOOD
<button onClick={handleClick}>Submit</button>
<nav>...</nav>
<main>...</main>
<header>...</header>

// ❌ BAD
<div onClick={handleClick}>Submit</div>
```

**Add ARIA labels where needed**:
```javascript
<button aria-label="Delete transaction" onClick={handleDelete}>
  <TrashIcon />
</button>

<input
  type="text"
  aria-label="Search transactions"
  placeholder="Search..."
/>
```

**Ensure keyboard navigation**:
```javascript
const handleKeyPress = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    handleAction();
  }
};

<div
  role="button"
  tabIndex={0}
  onClick={handleAction}
  onKeyPress={handleKeyPress}
>
  Action
</div>
```

### Performance Optimization

**Use React.memo for expensive components**:
```javascript
import React, { memo } from 'react';

const ExpensiveComponent = memo(({ data }) => {
  // Heavy rendering logic
  return <div>{/* ... */}</div>;
});
```

**Use useCallback for stable function references**:
```javascript
import { useCallback } from 'react';

const memoizedCallback = useCallback(() => {
  doSomething(a, b);
}, [a, b]); // Only recreate if a or b change
```

**Use useMemo for expensive calculations**:
```javascript
import { useMemo } from 'react';

const expensiveValue = useMemo(() => {
  return computeExpensiveValue(a, b);
}, [a, b]);
```

### Error Boundaries

**Wrap critical components**:
```javascript
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback />;
    }
    return this.props.children;
  }
}
```

### Styling

**Component-level stylesheets**:
```javascript
import './TransactionList.css';

// Use BEM or similar naming convention
<div className="transaction-list">
  <div className="transaction-list__header">...</div>
  <div className="transaction-list__body">...</div>
</div>
```

**Conditional classes**:
```javascript
<div className={`stat-card ${trend > 0 ? 'positive' : 'negative'}`}>
  ...
</div>

// Or use classnames library
import classNames from 'classnames';

<div className={classNames('stat-card', {
  'stat-card--positive': trend > 0,
  'stat-card--negative': trend < 0,
  'stat-card--disabled': disabled
})}>
```

## Testing Guidelines

**Test user interactions, not implementation**:
```javascript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransactionForm from './TransactionForm';

test('submits form with correct data', async () => {
  const user = userEvent.setup();
  const onSubmit = jest.fn();
  
  render(<TransactionForm onSubmit={onSubmit} />);
  
  await user.type(screen.getByLabelText(/description/i), 'Coffee');
  await user.type(screen.getByLabelText(/amount/i), '5.99');
  await user.click(screen.getByRole('button', { name: /submit/i }));
  
  await waitFor(() => {
    expect(onSubmit).toHaveBeenCalledWith({
      description: 'Coffee',
      amount: '5.99'
    });
  });
});
```

## Code Review Checklist (Frontend)

Before submitting code, verify:
- [ ] Functional components with hooks (no class components)
- [ ] Props destructured in parameters
- [ ] useEffect dependencies specified correctly
- [ ] Loading, error, and success states handled
- [ ] API calls wrapped in try-catch
- [ ] Service layer used (no direct axios calls in components)
- [ ] No prop drilling (use Context for deep passing)
- [ ] Event handlers named consistently (handle*)
- [ ] Semantic HTML elements used
- [ ] ARIA labels for accessibility
- [ ] No console.log statements
- [ ] Tests added for new components
- [ ] Component file names in PascalCase
