
import type {
  FinancialData,
  ForecastResult,
  ForecastPoint,
} from "./finance-types";

export interface ForecastOptions {
  days?: number;
  dropClient?: string;
  newMonthlyCost?: number;
}

export function projectCash(
  data: FinancialData,
  options: ForecastOptions = {}
): ForecastResult {
  const days = Math.max(1, Math.min(options.days ?? 90, 365));

  const monthlyExpenses = data.recurringExpenses
    .filter((expense) => expense.active)
    .reduce((total, expense) => total + expense.monthlyAmount, 0);

  const dailyExpenses =
    (monthlyExpenses + (options.newMonthlyCost ?? 0)) / 30;

  let balance = data.openingCash;
  let runwayDate: string | null = null;
  let runwayDays: number | null = null;

  const forecast: ForecastPoint[] = [];

  for (let day = 1; day <= days; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);

    const dateString = date.toISOString().slice(0, 10);

    let income = 0;

    for (const invoice of data.invoices) {
      if (
        invoice.status !== "paid" &&
        invoice.expectedPaymentDate === dateString &&
        invoice.clientId !== options.dropClient
      ) {
        income += invoice.amount;
      }
    }

    const expenses = dailyExpenses;

    balance += income - expenses;

    if (balance <= 0 && runwayDate === null) {
      runwayDate = dateString;
      runwayDays = day;
    }

    forecast.push({
      date: dateString,
      balance: Math.round(balance * 100) / 100,
      income,
      expenses: Math.round(expenses * 100) / 100,
    });
  }

  return {
    openingCash: data.openingCash,
    endingBalance: Math.round(balance * 100) / 100,
    runwayDate,
    runwayDays,
    forecast,
  };
}
