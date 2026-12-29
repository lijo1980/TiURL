"use client";

import { useEffect, useState } from "react";
import CopyButton from "./CopyButton";
import { announceSession, onSessionChange } from "./NavAuth";

export default function Playground() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [quota, setQuota] = useState(null);
  const [note, setNote] = useState("");
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMethod, setAuthMethod] = useState("otp");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [apiKeyBusy, setApiKeyBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/session");
        const data = await res.json();
        if (active && res.ok) {
          setUser(data.user);
          setQuota(data.quota);
        }
      } catch {
        if (active) setAuthError("Account service is unavailable. Try again shortly.");
      } finally {
        if (active) setSessionLoading(false);
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, []);

  // The one place the card reacts to a sign-in or sign-out: nothing from the
  // previous session may stay on screen.
  useEffect(
    () =>
      onSessionChange((session) => {
        setUser(session.user);
        setQuota(session.quota);
        setResult(null);
        setError(null);
        setAuthError("");
        setApiKey("");
        setPassword("");
        setOtp("");
        setOtpSent(false);
        setNote(session.user ? "" : "Logged out. New links now use the anonymous 48-hour tier.");
      }),
    []
  );

  function completeAuthentication(data) {
    announceSession(data);
  }

  function changeAuthMode(mode) {
    setAuthMode(mode);
    setAuthError("");
    setOtp("");
    setOtpSent(false);
    if (mode === "signup") setAuthMethod("password");
  }

  async function authenticate(e) {
    e.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch(`/api/auth/${authMode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || "Could not authenticate.");
      } else if (authMode === "signup" && data.pending_verification) {
        setPassword("");
        setOtp("");
        setOtpSent(true);
        setAuthMethod("otp");
      } else {
        completeAuthentication(data);
      }
    } catch {
      setAuthError("Account service is unavailable. Try again shortly.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function requestOtp(e) {
    e.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, mode: authMode }),
      });
      const data = await res.json();
      if (res.status === 429 && authMode === "login") {
        // A code was requested recently, so let the user enter it.
        setAuthError(`${data.message} Enter the latest code from your email.`);
        setOtpSent(true);
      } else if (!res.ok) {
        setAuthError(data.message || "Could not send the OTP.");
      } else {
        setOtp("");
        setOtpSent(true);
      }
    } catch {
      setAuthError("Email service is unavailable. Try again shortly.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, mode: authMode, code: otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || "Could not verify the OTP.");
      } else {
        completeAuthentication(data);
      }
    } catch {
      setAuthError("Account service is unavailable. Try again shortly.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function generateApiKey() {
    setApiKeyBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "API and MCP" }),
      });
      const data = await res.json();
      if (res.ok) setApiKey(data.key);
      else setAuthError("Could not create an API key. Try again.");
    } catch {
      setAuthError("Account service is unavailable. Try again shortly.");
    } finally {
      setApiKeyBusy(false);
    }
  }

  async function logout() {
    setAuthBusy(true);
    setAuthError("");
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        announceSession();
      } else {
        setAuthError("Could not log out. Try again.");
      }
    } catch {
      setAuthError("Account service is unavailable. Try again shortly.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    setNote("");

    const finalUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : "https://" + url.trim();

    try {
      const res = await fetch("/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: finalUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(data);
        setQuota(data.quota);
        setUrl("");
      } else {
        setError(data);
        if (typeof data.used === "number") setQuota({ used: data.used, limit: data.limit });
      }
    } catch {
      setError({ error: "network_error", message: "Network hiccup · the API didn't answer. Try again." });
    }
    setBusy(false);
  }

  async function revoke(code, token) {
    setNote("");
    const res = await fetch(`/api/links/${code}`, {
      method: "DELETE",
      headers: { "x-revoke-token": token },
    });
    if (res.status === 204) {
      setResult(null);
      setNote(`revoked tiurl.in/${code} · it now answers 404. the quota slot is not refunded.`);
    } else {
      setError({ error: "revoke_failed", message: "Couldn't revoke that link · token mismatch." });
    }
  }

  const exp = result?.expires_at
    ? new Date(result.expires_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;
  const validity = result?.link_type === "anonymous"
    ? "48h"
    : result?.plan === "free"
      ? "30d"
      : result?.plan === "pro"
        ? "1y"
        : "lifetime";
  const hourlyLimit = user?.plan === "scale" ? 500 : user?.plan === "pro" ? 100 : 10;
  const pct = quota ? Math.min(100, Math.round((quota.used / quota.limit) * 100)) : 0;

  return (
    <div className="demo-grid">
      <div className="account-wrap" id="account">
        {user ? (
          <div className="account-signed">
            <div>
              <span className="account-label">{user.plan} account active</span>
              <strong>{user.email}</strong>
              <p>100 links per rolling 30 days · every link valid for 30 days</p>
            </div>
            <div className="account-actions">
              <a className="chip-btn" href="/dashboard">dashboard</a>
              <button className="chip-btn" type="button" onClick={generateApiKey} disabled={apiKeyBusy}>
                {apiKeyBusy ? "creating…" : "create API key"}
              </button>
              <button className="chip-btn" type="button" onClick={logout} disabled={authBusy}>
                {authBusy ? "logging out…" : "log out"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="account-heading">
              <div>
                <span className="account-label">free account</span>
                <h3>100 links. 30-day validity.</h3>
                <p>Create a free account to keep more links alive for longer.</p>
              </div>
              <div className="auth-toggle" role="group" aria-label="Account action">
                <button
                  className={authMode === "login" ? "auth-tab active" : "auth-tab"}
                  type="button"
                  onClick={() => changeAuthMode("login")}
                >
                  log in
                </button>
                <button
                  className={authMode === "signup" ? "auth-tab active" : "auth-tab"}
                  type="button"
                  onClick={() => changeAuthMode("signup")}
                >
                  sign up
                </button>
              </div>
            </div>
            {authMethod === "password" ? (
              <form className="auth-form" onSubmit={authenticate}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-label="Email address"
                  autoComplete="email"
                  maxLength={254}
                  required
                />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password · 8+ characters"
                  aria-label="Password"
                  autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                  minLength={8}
                  maxLength={128}
                  required
                />
                <button type="submit" disabled={authBusy || sessionLoading}>
                  {sessionLoading ? "checking…" : authBusy ? "please wait…" : authMode === "signup" ? "send registration OTP" : "log in"}
                </button>
              </form>
            ) : (
              <form className="auth-form otp-request" onSubmit={otpSent ? verifyOtp : requestOtp}>
                {!otpSent && (
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Email address"
                    autoComplete="email"
                    maxLength={254}
                    required
                  />
                )}
                {otpSent && (
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="6-digit OTP"
                    aria-label="One-time password"
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    required
                    autoFocus
                  />
                )}
                <button type="submit" disabled={authBusy || sessionLoading}>
                  {sessionLoading
                    ? "checking…"
                    : authBusy
                      ? "please wait…"
                      : otpSent
                        ? `verify & ${authMode === "signup" ? "sign up" : "log in"}`
                        : `send ${authMode === "signup" ? "registration" : "login"} OTP`}
                </button>
              </form>
            )}
            <div className="auth-options">
              {authMode === "login" && (
                <button
                  className="auth-link"
                  type="button"
                  onClick={() => { setAuthMethod(authMethod === "otp" ? "password" : "otp"); setOtpSent(false); setAuthError(""); }}
                >
                  {authMethod === "otp" ? "use password instead" : "use email OTP instead"}
                </button>
              )}
              {otpSent && (
                <>
                  <span>OTP sent to {email} · valid for 10 minutes</span>
                  <button className="auth-link" type="button" onClick={() => { setOtpSent(false); setOtp(""); setAuthError(""); if (authMode === "signup") setAuthMethod("password"); }}>
                    change email
                  </button>
                </>
              )}
            </div>
          </>
        )}
        {user && apiKey && (
          <div className="api-key-result">
            <span>Copy this API key now. It is shown only once.</span>
            <code>{apiKey}</code>
            <CopyButton text={apiKey} label="copy API key" />
          </div>
        )}
        {authError && <p className="auth-error" role="alert">{authError}</p>}
      </div>

      <div className="play-wrap">
        <form className="play-form" onSubmit={submit}>
          <input
            className="play-input"
            type="text"
            inputMode="url"
            placeholder="paste.any.long.url-from-your-agent.com/output?raw=true"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            aria-label="URL to shorten"
            spellCheck="false"
          />
          <button className="play-btn" disabled={busy || !url.trim()} type="submit">
            {busy ? "…" : "shorten →"}
          </button>
        </form>

        <p className="play-hint">
          {user
            ? `${user.plan} account · ${hourlyLimit} links/hour · each link valid for 30 days or your paid-plan term`
            : "Generate a free link valid for 48 hours · 5 links/hour · Sign up for 10/hour and 30-day validity"}
        </p>

        {error && (
          <div className="error-card">
            <div>
              ✕ <b>{error.error}</b> · {error.message}
            </div>
            {error.error === "free_limit_reached" && (
              <div className="sub">
                fix: $2/mo → 2,000 links with 1-year validity · $5/mo → 5,000 links with lifetime validity
              </div>
            )}
          </div>
        )}

        {result && (
          <div className="result">
            <a className="result-short" href={result.short} target="_blank" rel="noreferrer">
              {result.short}
            </a>
            <div className="result-row">
              <span>→ {result.target}</span>
            </div>
            <div className="result-row">
              <span>{exp ? `expires ${exp}` : "never expires"} · {validity} · {result.link_type}</span>
              <span>code: {result.code}</span>
            </div>
            <div className="result-actions">
              <CopyButton text={result.short} label="copy link" />
              <button className="chip-btn danger" onClick={() => revoke(result.code, result.revoke_token)}>
                revoke
              </button>
            </div>
          </div>
        )}

        {note && <div className="note-card">{note}</div>}

        {user && quota && (
          <div className="quota">
            <span>
              {quota.used} / {quota.limit} Free account links used in the last 30 days
            </span>
            <div className="quota-bar">
              <div className="quota-fill" style={{ width: pct + "%" }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
