---
test: ../cfo-navigation-smoke_test.md
status: failed
started: 2026-11-26T02:46:58.461Z
duration_s: 140.4
session_id: 50a007a8-f914-415a-906e-9e4169a05665
---

# Session: cfo-navigation-smoke — Result

## Step 1 ✗ failed (140.4s)
md5: 68073d4ff56363b7f9e93634b7ed8cec
Reason: navigate_node: post-nav capture failed: TimeoutError: screenshot: Timeout 60000ms exceeded.
Call log:
  - taking page screenshot

Open http://localhost:8080/welcome. Click 'Open the dashboard'. Verify the URL is http://localhost:8080/dashboard and the dashboard is visible. Stop immediately after verification. Do not open chat, revisit welcome, inspect financial data, or perform any other actions.
