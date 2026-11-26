
import type { FinancialData } from "./finance-types";

const daysFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

const daysAgo = (days: number) => daysFromNow(-days);

export const seedFinancialData: FinancialData = {
  openingCash: 8000,

  clients: [
    {
      id: "client-a",
      name: "Acme Technologies",
      monthlyIncome: 8500,
    },
    {
      id: "client-b",
      name: "Pixel Studio",
      monthlyIncome: 2500,
    },
    {
      id: "client-c",
      name: "Nova Digital",
      monthlyIncome: 1500,
    },
  ],

  transactions: [
    {
      id: "t1",
      date: daysAgo(170),
      description: "Acme monthly payment",
      amount: 8500,
      type: "income",
      category: "Client Income",
      clientId: "client-a",
    },
    {
      id: "t2",
      date: daysAgo(155),
      description: "Adobe subscription",
      amount: 65,
      type: "expense",
      category: "Software",
    },
    {
      id: "t3",
      date: daysAgo(140),
      description: "Pixel Studio payment",
      amount: 2500,
      type: "income",
      category: "Client Income",
      clientId: "client-b",
    },
    {
      id: "t4",
      date: daysAgo(120),
      description: "Figma subscription",
      amount: 45,
      type: "expense",
      category: "Software",
    },
    {
      id: "t5",
      date: daysAgo(105),
      description: "Acme monthly payment",
      amount: 8500,
      type: "income",
      category: "Client Income",
      clientId: "client-a",
    },
    {
      id: "t6",
      date: daysAgo(90),
      description: "Adobe subscription",
      amount: 65,
      type: "expense",
      category: "Software",
    },
    {
      id: "t7",
      date: daysAgo(75),
      description: "Nova Digital payment",
      amount: 1500,
      type: "income",
      category: "Client Income",
      clientId: "client-c",
    },
    {
      id: "t8",
      date: daysAgo(60),
      description: "Acme monthly payment",
      amount: 8500,
      type: "income",
      category: "Client Income",
      clientId: "client-a",
    },
    {
      id: "t9",
      date: daysAgo(45),
      description: "Figma subscription",
      amount: 45,
      type: "expense",
      category: "Software",
    },
    {
      id: "t10",
      date: daysAgo(30),
      description: "Pixel Studio payment",
      amount: 2500,
      type: "income",
      category: "Client Income",
      clientId: "client-b",
    },
    {
      id: "t11",
      date: daysAgo(15),
      description: "Office and operating costs",
      amount: 1200,
      type: "expense",
      category: "Operations",
    },
    {
      id: "t12",
      date: daysAgo(5),
      description: "Cloud hosting",
      amount: 180,
      type: "expense",
      category: "Technology",
    },
  ],

  invoices: [
    {
      id: "inv-001",
      clientId: "client-a",
      clientName: "Acme Technologies",
      amount: 8500,
      dueDate: daysAgo(40),
      expectedPaymentDate: daysFromNow(65),
      status: "overdue",
    },
    {
      id: "inv-002",
      clientId: "client-b",
      clientName: "Pixel Studio",
      amount: 2500,
      dueDate: daysFromNow(20),
      expectedPaymentDate: daysFromNow(20),
      status: "pending",
    },
    {
      id: "inv-003",
      clientId: "client-c",
      clientName: "Nova Digital",
      amount: 1500,
      dueDate: daysFromNow(35),
      expectedPaymentDate: daysFromNow(35),
      status: "pending",
    },
  ],

  recurringExpenses: [
    {
      id: "exp-001",
      name: "Office and operating costs",
      monthlyAmount: 3200,
      nextDueDate: daysFromNow(5),
      active: true,
    },
    {
      id: "exp-002",
      name: "Adobe Creative Cloud",
      monthlyAmount: 65,
      nextDueDate: daysFromNow(10),
      active: true,
    },
    {
      id: "exp-003",
      name: "Figma Professional",
      monthlyAmount: 45,
      nextDueDate: daysFromNow(10),
      active: true,
    },
    {
      id: "exp-004",
      name: "Cloud hosting",
      monthlyAmount: 180,
      nextDueDate: daysFromNow(15),
      active: true,
    },
  ],
};
