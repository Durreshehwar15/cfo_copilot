import { spawn, execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";

const reportDir = ".testmuai/reports";
const reportPath = `${reportDir}/cfo-kane-report.json`;
const objective =
  "Open the CFO Copilot welcome page. Navigate to the dashboard. Verify that the CFO dashboard heading and main financial overview are visible. Stop after verification.";

await mkdir(reportDir, { recursive: true });

let stdout = "";
let stderr = "";
let timedOut = false;
let finalEvent = null;
let events = [];

const saveReport = async status => {
  await writeFile(reportPath, JSON.stringify({
    status,
    objective,
    timedOut,
    finalEvent,
    events,
    stdout,
    stderr,
    updatedAt: new Date().toISOString()
  }, null, 2));
};

// Save immediately, even before Kane starts.
await saveReport("RUNNING");

const child = spawn("kane-cli", [
  "run",
  objective,
  "--url", "http://localhost:8080/welcome",
  "--max-steps", "5",
  "--timeout", "60",
  "--assertion-mode", "dom",
  "--name", "CFO-Copilot-Verification",
  "--agent"
], {
  shell: true,
  stdio: ["ignore", "pipe", "pipe"]
});

const processData = (chunk, isError) => {
  const value = chunk.toString();

  if (isError) stderr += value;
  else {
    stdout += value;

    for (const line of value.split(/\r?\n/)) {
      try {
        const event = JSON.parse(line);
        events.push(event);

        if (event.type === "run_end" || event.event === "run_end") {
          finalEvent = event;
        }
      } catch {}
    }
  }

  void saveReport(timedOut ? "TIMEOUT" : "RUNNING");
};

child.stdout.on("data", chunk => processData(chunk, false));
child.stderr.on("data", chunk => processData(chunk, true));

const timer = setTimeout(() => {
  timedOut = true;
  void saveReport("TIMEOUT");

  if (child.pid && process.platform === "win32") {
    try {
      execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore"
      });
    } catch {}
  } else {
    child.kill("SIGTERM");
  }
}, 90000);

const exitCode = await new Promise(resolve => {
  child.on("close", resolve);
  child.on("error", error => {
    stderr += error.message;
    resolve(127);
  });
});

clearTimeout(timer);

const status = timedOut
  ? "TIMEOUT"
  : exitCode === 0 && finalEvent
    ? "COMPLETED_UNVERIFIED"
    : "FAIL";

await saveReport(status);

console.log(`\nKane status: ${status}`);
console.log(`Exit code: ${exitCode}`);
console.log(`Report: ${reportPath}`);

if (status !== "COMPLETED_UNVERIFIED") process.exitCode = 1;
