---
mode: testing
max_steps: 1
timeout: 90
target: cdp
cdp_endpoint: http://127.0.0.1:9222
---

# Session: CFO-00-Title-Check

## Step 1
On the currently open welcome page, immediately read the browser document title. Store the value as page_title. Report page_title and stop. Do not navigate, click, or perform any other action.
