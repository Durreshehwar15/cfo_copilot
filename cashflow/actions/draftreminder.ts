import { defineAction } from "@agent-native/core/action";
import { z } from "zod";

import { loadActionFinancialData } from "../lib/data/load-action-financial-data.ts";

export default defineAction({
  description:
    "Draft professional payment reminder emails for pending or overdue invoices. Use actual company invoice records. Never send emails automatically. Always require human approval before sending.",

  schema: z.object({
    mode: z.enum(["demo", "real"]).default("demo")
      .describe("Use demo sample data or real imported company data"),

    clientName: z.string().optional()
      .describe("Optional client name to prepare a reminder for"),

    includePending: z.boolean().default(false)
      .describe("Whether to include pending invoices as well as overdue invoices"),
  }),

  http: { method: "POST" },

  run: async ({ mode, clientName, includePending }) => {
    try {
      const loaded = await loadActionFinancialData(mode);
      const data = loaded.data;

      const matchingInvoices = data.invoices.filter((invoice) => {
        const matchesClient = clientName
          ? invoice.clientName.toLowerCase().includes(clientName.toLowerCase())
          : true;

        const matchesStatus =
          invoice.status === "overdue" ||
          (includePending && invoice.status === "pending");

        return matchesClient && matchesStatus;
      });

      if (clientName && matchingInvoices.length === 0) {
        return {
          success: false,
          mode,
          message: `No unpaid or overdue invoices found for "${clientName}".`,
          availableClients: data.clients.map((client) => client.name),
        };
      }

      const drafts = matchingInvoices.map((invoice) => {
        const isOverdue = invoice.status === "overdue";

        const subject = isOverdue
          ? `Payment Reminder: Invoice ${invoice.id} is overdue`
          : `Payment Reminder: Invoice ${invoice.id}`;

        const body = `Dear ${invoice.clientName},

I hope you are doing well.

This is a friendly reminder regarding invoice ${invoice.id} for $${invoice.amount.toLocaleString("en-US")}.

Invoice due date: ${invoice.dueDate}
Invoice status: ${invoice.status}

${
  isOverdue
    ? "Our records indicate that this invoice is overdue. Could you please share an update on the expected payment date?"
    : "We would appreciate it if you could arrange payment by the due date."
}

Please let us know if you need another copy of the invoice or have any questions.

Thank you for your continued business.

Best regards,
Accounts Team`;

        return {
          invoiceId: invoice.id,
          clientName: invoice.clientName,
          amount: invoice.amount,
          dueDate: invoice.dueDate,
          expectedPaymentDate: invoice.expectedPaymentDate,
          status: invoice.status,
          priority: isOverdue ? "high" : "normal",
          subject,
          body,
          approvalRequired: true,
          approved: false,
          sent: false,
        };
      });

      return {
        success: true,
        mode: loaded.mode,
        dataSource: loaded.source,
        totalDrafts: drafts.length,
        overdueDrafts: drafts.filter(
          (draft) => draft.status === "overdue"
        ).length,
        pendingDrafts: drafts.filter(
          (draft) => draft.status === "pending"
        ).length,
        totalInvoiceAmount: drafts.reduce(
          (sum, draft) => sum + draft.amount,
          0
        ),
        drafts,
        safety:
          "These are draft emails only. No emails have been sent. Human approval is required before sending.",
      };
    } catch (error) {
      return {
        success: false,
        mode,
        error: error instanceof Error ? error.message : "Unable to load financial data.",
      };
    }
  },
});
