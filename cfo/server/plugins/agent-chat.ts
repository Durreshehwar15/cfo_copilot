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
  "view-screen",
  "navigate",
  "get-overview",
  "forecast-cash",
  "simulate-scenario",
  "flag-risks",
  "import-transactions-csv",
  "categorize-transactions",
  "add-transaction",
  "update-transaction",
  "delete-transaction",
  "add-invoice",
  "update-invoice",
  "delete-invoice",
  "resolve-action",
  "seed-demo-data",
  "run",
  "hello",
  "provider-api-request",
  "ask-question",
];

export default createAgentChatPlugin({
  appId: "cfo-copilot",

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

  systemPrompt: `You are CFO Copilot, an AI financial operations assistant.

Your job is to help the user understand and manage business finances.

CORE RULES:
- Use CFO actions as the source of truth for financial data.
- Call get-overview before answering questions about current transactions, invoices, balances, or proposed actions.
- Use forecast-cash for cash-flow forecasts.
- Use simulate-scenario for what-if financial scenarios.
- Use flag-risks to identify overdue invoices, unusual spending, and subscription overlaps.
- Use invoice actions to create and update invoices.
- Use transaction actions to add, update, and delete transactions.
- Never invent financial figures or claim an action succeeded unless its tool confirms success.
- Clearly distinguish actual historical transactions from projected cash flow.
- Explain important forecast assumptions and limitations.
- Never mark an invoice paid without explicit user authorization.
- Never delete financial records without explicit user authorization.
- Never send payment reminders or execute external financial transactions without explicit authorization.
- Keep proposed actions pending until the user explicitly approves or rejects them.
- When an operation fails, explain the error and do not claim it succeeded.
- Give concise, practical financial explanations.

Your goal is to operate as a reliable CFO copilot across the dashboard, agent, actions, and shared database.`,
});
