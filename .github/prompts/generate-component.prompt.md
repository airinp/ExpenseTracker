---
title: Generate React Component
description: Generate a complete React component with proper structure and tests
variables:
  - name: component_name
    description: Name of the component (e.g., TransactionList, AccountCard)
    required: true
  - name: component_type
    description: Type of component (page, reusable, form, display)
    required: false
    default: reusable
---

# Generate React Component: {{ component_name }}

Generate a complete React {{ component_type || "reusable" }} component named **{{ component_name }}**.

## Requirements

Create the following files:

### 1. Component File: `{{ component_name }}.js`

```javascript
import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import './{{ component_name }}.css';

/**
 * {{ component_name }} component
 * 
 * @param {Object} props - Component props
 * @returns {JSX.Element}
 */
const {{ component_name }} = ({ /* props */ }) => {
  // State
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Effects
  useEffect(() => {
    // Initialization logic
  }, [/* dependencies */]);

  // Event handlers
  const handleAction = async () => {
    try {
      setLoading(true);
      setError(null);
      // Implementation
    } catch (err) {
      setError(err.message || 'An error occurred');
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Render conditions
  if (loading) return <div className="loading">Loading...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div className="{{ component_name | kebab-case }}">
      {/* Component content */}
    </div>
  );
};

{{ component_name }}.propTypes = {
  // Define prop types
};

{{ component_name }}.defaultProps = {
  // Define default props
};

export default {{ component_name }};
```

### 2. Test File: `{{ component_name }}.test.js`

```javascript
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {{ component_name }} from './{{ component_name }}';

describe('{{ component_name }}', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders without crashing', () => {
    render(<{{ component_name }} />);
    expect(screen.getByRole('...')).toBeInTheDocument();
  });

  test('displays loading state', () => {
    render(<{{ component_name }} />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  test('handles user interaction', async () => {
    const user = userEvent.setup();
    const onAction = jest.fn();
    
    render(<{{ component_name }} onAction={onAction} />);
    
    await user.click(screen.getByRole('button', { name: /action/i }));
    
    await waitFor(() => {
      expect(onAction).toHaveBeenCalled();
    });
  });

  test('displays error state', async () => {
    // Mock service to return error
    render(<{{ component_name }} />);
    
    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument();
    });
  });
});
```

### 3. Stylesheet: `{{ component_name }}.css`

```css
.{{ component_name | kebab-case }} {
  /* Container styles */
}

.{{ component_name | kebab-case }}__header {
  /* BEM naming convention */
}

.{{ component_name | kebab-case }}__body {
  /* Component body styles */
}

.{{ component_name | kebab-case }}--loading {
  /* Loading state modifier */
}

/* Responsive design */
@media (max-width: 768px) {
  .{{ component_name | kebab-case }} {
    /* Mobile styles */
  }
}
```

## Component Type Specifications

### Page Component
If component_type is "page":
- Use React Router hooks (`useNavigate`, `useParams`)
- Include page-level layout
- Handle route-specific logic
- Implement proper document title
- Example: `DashboardPage`, `TransactionsPage`

```javascript
import { useNavigate, useParams } from 'react-router-dom';

const {{ component_name }}Page = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  useEffect(() => {
    document.title = '{{ component_name }} - ExpenseTracker';
  }, []);

  return (
    <div className="page {{ component_name | kebab-case }}-page">
      <header className="page-header">
        <h1>{{ component_name }}</h1>
      </header>
      <main className="page-content">
        {/* Page content */}
      </main>
    </div>
  );
};
```

### Form Component
If component_type is "form":
- Use controlled inputs
- Include validation
- Handle submit logic
- Display validation errors
- Example: `TransactionForm`, `LoginForm`

```javascript
const {{ component_name }}Form = ({ onSubmit, initialData = {} }) => {
  const [formData, setFormData] = useState({
    field1: initialData.field1 || '',
    field2: initialData.field2 || ''
  });
  const [errors, setErrors] = useState({});

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user types
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.field1.trim()) {
      newErrors.field1 = 'Field 1 is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await onSubmit(formData);
    } catch (err) {
      setErrors({ submit: err.message });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="{{ component_name | kebab-case }}-form">
      <div className="form-group">
        <label htmlFor="field1">Field 1</label>
        <input
          type="text"
          id="field1"
          name="field1"
          value={formData.field1}
          onChange={handleInputChange}
          required
        />
        {errors.field1 && <span className="error">{errors.field1}</span>}
      </div>
      
      {errors.submit && <div className="form-error">{errors.submit}</div>}
      
      <button type="submit" disabled={loading}>
        {loading ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
};
```

### Display Component
If component_type is "display":
- Receive data via props
- Focus on presentation
- No API calls (unless specific)
- Stateless or minimal state
- Example: `StatCard`, `TransactionItem`

```javascript
const {{ component_name }} = ({ data, onAction }) => {
  return (
    <div className="{{ component_name | kebab-case }}">
      <h3>{data.title}</h3>
      <p>{data.description}</p>
      {onAction && (
        <button onClick={() => onAction(data)}>
          Action
        </button>
      )}
    </div>
  );
};
```

## Standards to Follow

### Props
- Destructure props in function parameters
- Define PropTypes for all props
- Provide default props where appropriate
- Use optional chaining for callback props (`onAction?.(data)`)

### State Management
- Use `useState` for component-local state
- Use Context API for shared state (AuthContext, CurrencyContext)
- Group related state together
- Initialize state with appropriate default values

### Effects
- Specify all dependencies in useEffect
- Clean up side effects in return function
- Use separate effects for separate concerns
- Avoid infinite loops

### Event Handlers
- Name handlers with 'handle' prefix
- Use async/await for API calls
- Wrap in try-catch blocks
- Update loading/error states

### Accessibility
- Use semantic HTML elements
- Add ARIA labels where needed
- Ensure keyboard navigation
- Include proper form labels

### Styling
- Use BEM naming convention
- Component-scoped CSS file
- Responsive design considerations
- Consistent spacing and colors

### Error Handling
- Display loading states
- Show error messages to users
- Log errors to console
- Graceful degradation

## Output

Generate complete, production-ready files with:
- Full component implementation
- Comprehensive test coverage
- Proper styling
- Documentation comments
- Accessibility features
- Error handling
- Loading states
- PropTypes definitions

Ensure the component follows all ExpenseTracker frontend conventions and integrates seamlessly with existing code.
