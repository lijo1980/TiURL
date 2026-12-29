"use client";

import { useState } from "react";

export default function OAuthAuthorize({ authorization, clientName, initialUser }) {
  const [user, setUser] = useState(initialUser);
  const [authMode, setAuthMode] = useState("login");
  const [authMethod, setAuthMethod] = useState("otp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function completeAuthentication(data) {
    setUser(data.user);
    setPassword("");
    setOtp("");
    setOtpSent(false);
    setError("");
  }

  function changeAuthMode(mode) {
    setAuthMode(mode);
    setAuthMethod(mode === "signup" ? "password" : "otp");
    setOtp("");
    setOtpSent(false);
    setError("");
  }

  async function authenticate(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/auth/${authMode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Could not authenticate.");
      } else if (authMode === "signup" && data.pending_verification) {
        setPassword("");
        setOtpSent(true);
        setAuthMethod("otp");
      } else {
        completeAuthentication(data);
      }
    } catch {
      setError("Account service is unavailable. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function requestOtp(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, mode: authMode }),
      });
      const data = await response.json();
      if (response.status === 429 && authMode === "login") {
        // A code was requested recently, so let the user enter it.
        setError(`${data.message} Enter the latest code from your email.`);
        setOtpSent(true);
      } else if (!response.ok) setError(data.message || "Could not send the OTP.");
      else {
        setOtp("");
        setOtpSent(true);
      }
    } catch {
      setError("Email service is unavailable. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, mode: authMode, code: otp }),
      });
      const data = await response.json();
      if (!response.ok) setError(data.message || "Could not verify the OTP.");
      else completeAuthentication(data);
    } catch {
      setError("Account service is unavailable. Try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function switchAccount() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      setUser(null);
      setEmail("");
      setAuthMode("login");
      setAuthMethod("otp");
    } catch {
      setError("Could not log out. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="oauth-consent">
        <div className="oauth-account">
          <span>Signed in as</span>
          <strong>{user.email}</strong>
          <button className="auth-link" type="button" onClick={switchAccount} disabled={busy}>use another account</button>
        </div>
        <p><strong>{clientName}</strong> is requesting access to your TiURL MCP account.</p>
        <ul className="oauth-permissions">
          <li>Create short links using your account plan and quota</li>
          <li>List links owned by your account</li>
          <li>Revoke links owned by your account</li>
        </ul>
        <form action="/oauth/authorize/confirm" method="post">
          {Object.entries(authorization).map(([key, value]) => (
            <input key={key} type="hidden" name={key} value={value} />
          ))}
          <div className="oauth-actions">
            <button className="btn btn-solid" type="submit" name="decision" value="allow">Allow access</button>
            <button className="btn" type="submit" name="decision" value="deny">Deny</button>
          </div>
        </form>
        {error && <p className="auth-error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <p className="oauth-login-copy">Sign in to authorize <strong>{clientName}</strong> to use TiURL MCP.</p>
      <div className="auth-toggle" role="group" aria-label="Account action">
        <button className={authMode === "login" ? "auth-tab active" : "auth-tab"} type="button" onClick={() => changeAuthMode("login")}>log in</button>
        <button className={authMode === "signup" ? "auth-tab active" : "auth-tab"} type="button" onClick={() => changeAuthMode("signup")}>sign up</button>
      </div>
      {authMethod === "password" ? (
        <form className="auth-form" onSubmit={authenticate}>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" aria-label="Email address" autoComplete="email" maxLength={254} required />
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="password · 8+ characters" aria-label="Password" autoComplete={authMode === "signup" ? "new-password" : "current-password"} minLength={8} maxLength={128} required />
          <button type="submit" disabled={busy}>{busy ? "please wait…" : authMode === "signup" ? "send registration OTP" : "log in"}</button>
        </form>
      ) : (
        <form className="auth-form otp-request" onSubmit={otpSent ? verifyOtp : requestOtp}>
          {!otpSent && (
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" aria-label="Email address" autoComplete="email" maxLength={254} required />
          )}
          {otpSent && (
            <input type="text" value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit OTP" aria-label="One-time password" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required autoFocus />
          )}
          <button type="submit" disabled={busy}>
            {busy ? "please wait…" : otpSent ? `verify & ${authMode === "signup" ? "sign up" : "log in"}` : `send ${authMode === "signup" ? "registration" : "login"} OTP`}
          </button>
        </form>
      )}
      <div className="auth-options">
        {authMode === "login" && (
          <button className="auth-link" type="button" onClick={() => { setAuthMethod(authMethod === "otp" ? "password" : "otp"); setOtpSent(false); setError(""); }}>
            {authMethod === "otp" ? "use password instead" : "use email OTP instead"}
          </button>
        )}
        {otpSent && (
          <>
            <span>OTP sent to {email} · valid for 10 minutes</span>
            <button className="auth-link" type="button" onClick={() => { setOtpSent(false); setOtp(""); setError(""); if (authMode === "signup") setAuthMethod("password"); }}>change email</button>
          </>
        )}
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </div>
  );
}
