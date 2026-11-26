# Chat — Agent Guide

Chat is the minimal chat-first agent-native app. `/` redirects to shared sign-in, then `/home`, the editable Get started page. Chat lives at `/chat`; new chats start there. Actions carry capabilities; screens exist only for durable workflows.

## Skills

Search with `rg --hidden --follow`; read the exact linked guide before deeper work. `.agents/skills/build-an-app/SKILL.md` — start here for vague requests to create a domain app. `.agents/skills/adding-a-feature/SKILL.md` — cross-area feature checklist. Data/integrations: `.agents/skills/actions/SKILL.md`, `.agents/skills/storing-data/SKILL.md`, `.agents/skills/security/SKILL.md`, `.agents/skills/secrets/SKILL.md`, `.agents/skills/sharing/SKILL.md`. UI: `.agents/skills/frontend-design/SKILL.md`, `.agents/skills/shadcn-ui/SKILL.md`, `.agents/skills/client-side-routing/SKILL.md`. Agent context/workflows: `.agents/skills/context-awareness/SKILL.md`, `.agents/skills/real-time-sync/SKILL.md`, `.agents/skills/reliable-mutations/SKILL.md`, `.agents/skills/performance/SKILL.md`, `.agents/skills/delegate-to-agent/SKILL.md`. Framework: `.agents/skills/agent-native-docs/SKILL.md`, `.agents/skills/agent-native-toolkit/SKILL.md`, `.agents/skills/customizing-agent-native/SKILL.md`.

Use local docs only (no web research): `pnpm action docs-search --query "<topic>"`, `pnpm action docs-search --slug "<slug>"`, `pnpm action docs-search --list`, `pnpm action source-search --query "<pattern>"`, `pnpm action source-search --path <path>`, or `pnpm action source-search --list`. For external-agent integrations, read `pnpm action docs-search --slug "external-agents"`.

## Core rules

- UI feedback: target 100 ms, never exceed 400 ms; acknowledge before network work.
- Normal app data must flow through actions. Keep actions deterministic and focused; use agent chat/AgentSidebar for AI work and follow-ups in the same thread. Keep structured state in SQL and large files in configured storage; persist references only.
- For external integrations, inspect the workspace/provider connection catalog first; reuse its scoped resolver. Never hardcode credentials, webhook URLs, or private/customer data.
- Never fabricate. Report failures and recover; verify writes by reading the row or screen. Navigation is in `<current-screen>`; use `view-screen` for fresh visible-record details.

For custom branding, keep `server/plugins/agent-native-email-branding.ts` aligned: `app.name` appears in transactional email and optional `app.logoUrl` must be an absolute HTTPS URL.

## Application state

- `navigation` describes the view and selected ids. Chat is `chat` at `/chat` and `/chat/<threadId>`; the Get started page is `home` at `/home`; `/` opens shared sign-in/signup.
- Use `navigate` when supported and `view-screen` for a fresh read of visible details; basic navigation is already in `<current-screen>`.

## Building a domain app

Choose the primary workflow and route before editing. Add a domain route under `app/routes/` and set `app.homePath` in `server/plugins/agent-native-email-branding.ts` with `defineAppConfig`. The default Get started page lives at `/home`, and Chat stays at `/chat`; edit `app/routes/home.tsx` when replacing that page with a domain-specific home. Add a static link in `app/components/layout/Sidebar.tsx` before `ChatThreadsSection`; `Header.tsx` uses `APP_TITLE` elsewhere. Shared sidebar and AgentInspector remain.

Use `adding-a-feature` for functional parity and `frontend-design` for a user-facing screen. Keep feature guidance here; do not rewrite `README.md` or `DESIGN.md`. After all edits, run one typecheck, one doctor check, and one browser smoke of the primary workflow, including overlap rejection, cancellation freeing the slot, and authenticated landing. Skip production build and extra test suites.

Before building common workspace or agent UI, read `agent-native-toolkit`; for supported customization, read `customizing-agent-native`.

- Guarded verification: run `pnpm agent-native:doctor`; fix findings before done.

## CFO Copilot

Domain app: an agent that runs a freelancer's cash flow. Primary screen: `/dashboard`. Data lives in SQL tables `cfo_transactions`, `cfo_invoices`, `cfo_proposed_actions` (`server/db/schema.ts`). Money math is in `server/lib/finance.ts`.

| Action | Use it for |
| --- | --- |
| `get-overview` | Read all transactions, invoices and proposed actions. Call before answering questions about the user's money. |
| `forecast-cash` | 90-day cash forecast. For what-ifs pass `excludeClient` and/or `extraMonthlyCost`. |
| `categorize-transactions` | Categorize anything still `uncategorized`. |
| `update-transaction` | Change one transaction's category. |
| `flag-risks` | Find late invoices, overlapping subscriptions, spikes; queues proposed actions. |
| `resolve-action` | Approve/reject a proposed action. Only when the USER says so. |
| `seed-demo-data` | Load demo data (idempotent). |

Rules: never invent numbers (call `get-overview` / `forecast-cash` first); never approve or reject proposed actions yourself; the user decides.

## Auth and the landing page

- The login / sign-up card is `app/components/night/LoginCard.tsx`, shown on `/welcome` (`#login`). It posts to the framework's `/_agent-native/auth/login` and `/register` endpoints.
- `/welcome` is a public path (`PUBLIC_PATHS` in `app/root.tsx`). Every other route is session-gated, and a signed-out visitor is sent to `/welcome?next=<path>#login`.
- `/` redirects to `/welcome`. `rootAuth` is `false` in `server/plugins/auth.ts`; do not turn it back on or `/` serves the unthemed framework sign-in page again.
- The framework's `/sign-in` page still exists for Google, email-link and two-step sign-in. It is separate HTML, so CSS imported in `root.tsx` does not style it.
