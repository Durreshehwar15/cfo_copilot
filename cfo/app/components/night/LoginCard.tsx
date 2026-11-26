import { agentNativePath, appPath } from "@agent-native/core/client/api-path";
import {
  navigateForSession,
  useSession,
} from "@agent-native/core/client/use-session";
import { useState } from "react";
import { Link } from "react-router";

/**
 * Sign in / create account, built into the landing page so it shares the page's
 * theme. It calls the same framework endpoints as the stock /sign-in page
 * (/_agent-native/auth/login and /register), so sessions, cookies and password
 * rules are identical. Google, magic-link and two-step sign-in stay on /sign-in.
 */

type Mode = "login" | "signup";
type Notice = { kind: "error" | "ok"; text: string } | null;

async function post(path: string, body: unknown) {
  const res = await fetch(agentNativePath(path), {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = await res.json();
    if (parsed && typeof parsed === "object") data = parsed as Record<string, unknown>;
  } catch {
    // Non-JSON response: the status code still tells us what happened.
  }
  return { ok: res.ok, status: res.status, data };
}

const errorText = (data: Record<string, unknown>, fallback: string) =>
  typeof data.error === "string" && data.error ? data.error : fallback;

/** Where to go after signing in: ?next=/chat style, same-site paths only. */
function nextPath(): string {
  try {
    const next = new URLSearchParams(window.location.search).get("next");
    const sameSite = next && /^\/(?!\/)[^\\\s]*$/.test(next);
    const authPage = next && /^\/(sign-in|login|signup|welcome)(?:[/?#]|$)/.test(next);
    if (next && sameSite && !authPage) return next;
  } catch {
    // Fall through to the default.
  }
  return "/dashboard";
}

export function LoginCard() {
  const { session, status } = useSession();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [twoStep, setTwoStep] = useState(false);

  if (status === "authenticated" && session) {
    return (
      <div className="lp-auth lp-auth-hi">
        <p className="lp-auth-lead">
          Welcome back, <b>{session.email}</b>
        </p>
        <div className="lp-cta-row" style={{ justifyContent: "center" }}>
          <Link to="/dashboard" className="lp-btn lp-btn-solid lp-btn-lg">Open the dashboard</Link>
          <Link to="/chat" className="lp-btn lp-btn-lg">Talk to the agent</Link>
        </div>
      </div>
    );
  }

  const switchMode = (next: Mode) => {
    setMode(next);
    setNotice(null);
    setTwoStep(false);
    setConfirm("");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(addr)) {
      setNotice({ kind: "error", text: "Enter a valid email address." });
      return;
    }
    if (!password) {
      setNotice({ kind: "error", text: "Enter your password." });
      return;
    }
    if (mode === "signup" && password !== confirm) {
      setNotice({ kind: "error", text: "The two passwords don't match." });
      return;
    }

    setBusy(true);
    setNotice(null);
    setTwoStep(false);
    try {
      if (mode === "signup") {
        const created = await post("/_agent-native/auth/register", { email: addr, password });
        if (!created.ok) {
          setNotice({ kind: "error", text: errorText(created.data, "Couldn't create the account.") });
          return;
        }
      }

      const login = await post("/_agent-native/auth/login", { email: addr, password });
      if (login.ok) {
        if (login.data.twoFactorRedirect === true) {
          setTwoStep(true);
          setNotice({ kind: "ok", text: "This account uses two-step sign-in. Finish on the full sign-in page." });
          return;
        }
        navigateForSession(appPath(nextPath()), "signed_in_app");
        return;
      }

      const message = errorText(login.data, "Invalid email or password.");
      if (login.status === 403 && /not verified|verification/i.test(message)) {
        setMode("login");
        setConfirm("");
        setNotice({ kind: "ok", text: "Almost there. Check your email to verify your address, then sign in." });
        return;
      }
      setNotice({ kind: "error", text: message });
    } catch {
      setNotice({ kind: "error", text: "Can't reach the server. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  const signup = mode === "signup";

  return (
    <div className="lp-auth">
      <div className="lp-auth-tabs" role="tablist" aria-label="Sign in or create an account">
        <button type="button" role="tab" className="lp-auth-tab" aria-selected={!signup} onClick={() => switchMode("login")}>
          Sign in
        </button>
        <button type="button" role="tab" className="lp-auth-tab" aria-selected={signup} onClick={() => switchMode("signup")}>
          Create account
        </button>
      </div>

      <form onSubmit={submit} noValidate>
        <label htmlFor="lp-email">Email</label>
        <input
          id="lp-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label htmlFor="lp-password">Password</label>
        <input
          id="lp-password"
          type="password"
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {signup && (
          <>
            <label htmlFor="lp-confirm">Confirm password</label>
            <input
              id="lp-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </>
        )}

        <button type="submit" className="lp-btn lp-btn-solid lp-btn-lg" disabled={busy}>
          {busy ? (signup ? "Creating account…" : "Signing in…") : signup ? "Create account" : "Sign in"}
        </button>
      </form>

      {notice && (
        <p className={`lp-auth-msg ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      <p className="lp-auth-alt">
        {twoStep ? (
          <a href={appPath("/sign-in")}>Continue to two-step sign-in</a>
        ) : (
          <>
            Google or email-link sign-in? <a href={appPath("/sign-in")}>More options</a>
          </>
        )}
      </p>
    </div>
  );
}
