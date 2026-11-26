
export type TransactionType = "income" | "expense";

export interface FinanceTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  category: string;
  clientId?: string;
}

export interface Client {
  id: string;
  name: string;
  monthlyIncome: number;
}

export interface Invoice {
  id: string;
  clientId: string;
  clientName: string;
  amount: number;
  dueDate: string;
  expectedPaymentDate: string;
  status: "paid" | "pending" | "overdue";
}

export interface RecurringExpense {
  id: string;
  name: string;
  monthlyAmount: number;
  nextDueDate: string;
  active: boolean;
}

export interface FinancialData {
  openingCash: number;
  transactions: FinanceTransaction[];
  clients: Client[];
  invoices: Invoice[];
  recurringExpenses: RecurringExpense[];
}

export interface ForecastPoint {
  date: string;
  balance: number;
  income: number;
  expenses: number;
}

export interface ForecastResult {
  openingCash: number;
  endingBalance: number;
  runwayDate: string | null;
  runwayDays: number | null;
  forecast: ForecastPoint[];
}
