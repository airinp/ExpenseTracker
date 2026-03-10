import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransactionPlansPage from '../TransactionPlansPage';
import { categoryService, transactionService, transactionPlanService } from '../../services/transactionService';

// ── Mocks ──────────────────────────────────────────────────────────────────────

jest.mock('../../services/transactionService');
jest.mock('../../context/CurrencyContext', () => ({
  useCurrency: () => ({
    formatAmount: (n) => `$${Number(n).toFixed(2)}`,
    currency: { symbol: '$', code: 'USD', locale: 'en-US' },
  }),
}));
jest.mock('../../utils/categoryColors', () => ({
  getCategoryColor: () => 'bg-gray-100 text-gray-800',
}));
jest.mock('../../utils/constants', () => ({
  TRANSACTION_TYPES: { INCOME: 'Income', EXPENSE: 'Expense', TRANSFER: 'Transfer' },
}));

const mockCategories = [
  { id: 1, name: 'Groceries', icon: '🛒', categoryType: 'Expense', isSystem: true },
  { id: 2, name: 'Dining',    icon: '🍽️', categoryType: 'Expense', isSystem: true },
  { id: 3, name: 'Salary',    icon: '💰', categoryType: 'Income',  isSystem: true },
];

const mockTransactions = [
  {
    id: 1,
    categoryId: 1,
    amount: 120.5,
    transactionDate: '2026-03-05T00:00:00',
    transactionType: { name: 'Expense' },
  },
];

const mockPlan = {
  id: 101,
  yearMonth: '2026-03',
  amount: 200,
  note: '',
  categoryId: 1,
  category: { id: 1, name: 'Groceries', icon: '🛒', categoryType: 'Expense' },
};

const setupMocks = ({
  categories = mockCategories,
  transactions = mockTransactions,
  plans = [],
} = {}) => {
  categoryService.getAll.mockResolvedValue({ data: { data: categories } });
  transactionService.getAll.mockResolvedValue({ data: { data: transactions } });
  transactionPlanService.getAll.mockResolvedValue({ data: { data: plans } });
};

// ── Tests ──────────────────────────────────────────────────────────────────────

describe('TransactionPlansPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default safe mocks so effects never call .then() on undefined
    transactionPlanService.getAll.mockResolvedValue({ data: { data: [] } });
    transactionPlanService.create.mockResolvedValue({ data: { data: {} } });
    transactionPlanService.update.mockResolvedValue({ data: { data: {} } });
    transactionPlanService.delete.mockResolvedValue({});
  });

  test('renders loading state initially', () => {
    categoryService.getAll.mockReturnValue(new Promise(() => {}));
    transactionService.getAll.mockReturnValue(new Promise(() => {}));
    transactionPlanService.getAll.mockReturnValue(new Promise(() => {}));

    render(<TransactionPlansPage />);

    expect(screen.getByLabelText(/loading plans/i)).toBeInTheDocument();
  });

  test('renders page heading and month after data loads', async () => {
    setupMocks();
    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /transaction plans/i })).toBeInTheDocument();
    });
    // Month label appears in the navigator span
    const allMonthLabels = screen.getAllByText(/March 2026/i);
    expect(allMonthLabels.length).toBeGreaterThanOrEqual(1);
  });

  test('renders empty state when no plans exist', async () => {
    setupMocks();
    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.getByText(/no plans for/i)).toBeInTheDocument();
    });
  });

  test('shows error message when data fetch fails', async () => {
    categoryService.getAll.mockRejectedValue(new Error('Network error'));
    transactionService.getAll.mockRejectedValue(new Error('Network error'));
    transactionPlanService.getAll.mockResolvedValue({ data: { data: [] } });

    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/failed to load data/i);
    });
  });

  test('opens Add Plan modal when button is clicked', async () => {
    setupMocks();
    render(<TransactionPlansPage />);

    // Wait for loading to complete (spinner disappears)
    await waitFor(() => {
      expect(screen.queryByLabelText(/loading plans/i)).not.toBeInTheDocument();
    });

    userEvent.click(screen.getByRole('button', { name: /add budget plan/i }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/new budget plan/i)).toBeInTheDocument();
  });

  test('closes modal when Cancel is clicked', async () => {
    setupMocks();
    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.queryByLabelText(/loading plans/i)).not.toBeInTheDocument();
    });

    userEvent.click(screen.getByRole('button', { name: /add budget plan/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    userEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('shows validation error when submitting empty form', async () => {
    setupMocks();
    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.queryByLabelText(/loading plans/i)).not.toBeInTheDocument();
    });

    userEvent.click(screen.getByRole('button', { name: /add budget plan/i }));
    userEvent.click(screen.getByRole('button', { name: /create plan/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/please select a category/i);
  });

  test('creates a plan via API and shows it as a card', async () => {
    setupMocks();
    transactionPlanService.create.mockResolvedValue({ data: { data: mockPlan } });
    transactionPlanService.getAll
      .mockResolvedValueOnce({ data: { data: [] } })     // initial month load
      .mockResolvedValueOnce({ data: { data: [mockPlan] } }); // reload after create

    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.queryByLabelText(/loading plans/i)).not.toBeInTheDocument();
    });

    // Open modal
    userEvent.click(screen.getByRole('button', { name: /add budget plan/i }));

    // Fill form
    userEvent.selectOptions(screen.getByLabelText(/category/i), '1');
    userEvent.clear(screen.getByLabelText(/budget amount/i));
    userEvent.type(screen.getByLabelText(/budget amount/i), '200');

    userEvent.click(screen.getByRole('button', { name: /create plan/i }));

    // Modal closed, card appears
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Groceries')).toBeInTheDocument();
    expect(transactionPlanService.create).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 200, yearMonth: expect.stringMatching(/^\d{4}-\d{2}$/) }),
    );
  });

  test('navigates to previous and next month', async () => {
    setupMocks();
    render(<TransactionPlansPage />);

    await waitFor(() => {
      expect(screen.queryByLabelText(/loading plans/i)).not.toBeInTheDocument();
    });

    userEvent.click(screen.getByRole('button', { name: /previous month/i }));
    expect(screen.getAllByText(/February 2026/i).length).toBeGreaterThanOrEqual(1);

    userEvent.click(screen.getByRole('button', { name: /next month/i }));
    expect(screen.getAllByText(/March 2026/i).length).toBeGreaterThanOrEqual(1);
  });

  test('deletes a plan via API', async () => {
    setupMocks({ plans: [mockPlan] });
    transactionPlanService.delete.mockResolvedValue({});

    render(<TransactionPlansPage />);

    await waitFor(() => screen.getByText('Groceries'));

    // Step 1: click trash icon → inline confirmation row appears
    userEvent.click(screen.getByRole('button', { name: /delete groceries plan/i }));
    expect(screen.getByRole('button', { name: /confirm delete groceries plan/i })).toBeInTheDocument();

    // Step 2: confirm the deletion
    userEvent.click(screen.getByRole('button', { name: /confirm delete groceries plan/i }));

    await waitFor(() => {
      expect(screen.queryByText('Groceries')).not.toBeInTheDocument();
    });
    expect(transactionPlanService.delete).toHaveBeenCalledWith(101);
    expect(screen.getByText(/no plans for/i)).toBeInTheDocument();
  });
});
