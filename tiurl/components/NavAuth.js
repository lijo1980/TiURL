"use client";

import { useEffect, useState } from "react";

const SESSION_EVENT = "tiurl:session";

// Keeps the header and the account card in step without a reload.
export function announceSession(user) {
  window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: user }));
}

export function onSessionChange(listener) {
  const handle = (event) => listener(event.detail);
  window.addEventListener(SESSION_EVENT, handle);
  return () => window.removeEventListener(SESSION_EVENT, handle);
}

export default function NavAuth({ loginHref }) {
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // A sign-in or sign-out on the page is newer than this first lookup.
    let outdated = false;
    const unsubscribe = onSessionChange((next) => {
      outdated = true;
      setUser(next);
    });
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && !outdated) setUser(data.user);
      })
      .catch(() => {});
    return () => {
      outdated = true;
      unsubscribe();
    };
  }, []);

  async function logout() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) announceSession(null);
    } catch {
      // The button stays as "log out" so it can be tried again.
    } finally {
      setBusy(false);
    }
  }

  if (!user) return <a className="nav-cta" href={loginHref}>log in</a>;

  return (
    <button className="nav-cta" type="button" onClick={logout} disabled={busy}>
      {busy ? "logging out…" : "log out"}
    </button>
  );
}
