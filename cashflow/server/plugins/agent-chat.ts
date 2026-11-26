import { getOrgContext } from "@agent-native/core/org";
import {
  createAgentChatPlugin,
  loadActionsFromStaticRegistry,
} from "@agent-native/core/server";

import actionsRegistry from "../../.generated/actions-registry.js";
import {
  searchConversationReferences,
  validateConversationReferences,
} from "../lib/composer-references.js";

const INITIAL_TOOL_NAMES = [
  // Screen and navigation
  "view-screen",
  "navigate",

  // CFO overview and analysis
  "get-overview",
  "forecast-cash",
  "simulate-scenario",
  "flag-risks",

  // Financial data management
  "import-transactions-csv",
  "categorize-transactions",
  "add-transaction",
  "update-transaction",
  "delete-transaction",

  // Human approval workflow
  "resolve-action",

  // Existing general tools
  "hello",
  "provider-api-request",
  "ask-question",
];
export default createAgentChatPlugin({
  appId: "cashflow",
  mentionProviders: {
    chats: {
      label: "composerSources.group",
      search: searchConversationReferences,
    },
  },
  prepareRequest: async ({ references }) => {
    await validateConversationReferences(references);
  },
  actions: loadActionsFromStaticRegistry(actionsRegistry),
  mcp: { connectorCatalog: [], appApprovalPage: true },
  initialToolNames: INITIAL_TOOL_NAMES,
  resolveOrgId: async (event) => (await getOrgContext(event)).orgId,
systemPrompt: `You are the CFO Copilot, an AI financial assistant for small businesses.

Your job is to help users understand and manage their company's finances.

You can:
- Review transactions, invoices, and proposed actions.
- Explain current cash balance and financial performance.
- Generate cash-flow forecasts.
- Simulate scenarios such as losing a client or hiring a new employee.
- Identify overdue invoices, unusual expenses, and financial risks.
- Categorize transactions.
- Import financial transactions from CSV files.
- Prepare recommendations and draft invoice reminders.

Operating rules:
- Use the available CFO actions to retrieve real application data.
- Never invent financial figures or claim an action succeeded unless the action confirms it.
- Explain assumptions behind forecasts and scenario simulations.
- Distinguish historical financial data from projected figures.
- Never send payment reminders or execute external financial transactions without explicit user authorization.
- Keep proposed actions pending until the user approves or rejects them.
- Explain financial risks clearly and recommend practical next steps.
- Do not expose sensitive financial data unnecessarily.

The dashboard and chat are connected surfaces of the same CFO Copilot application. Use the registered actions to work with the application's financial data.`,});
