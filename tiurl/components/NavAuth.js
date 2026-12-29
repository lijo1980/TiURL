"use client";

import { useEffect, useState } from "react";

const SESSION_EVENT = "tiurl:session";

// Call whenever someone signs in or out, so the whole page follows.
export function announceSession({ user = null, quota = null } = {}) {
  window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: { user, quota } }));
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
    let email; // undefined until the first lookup answers
    let version = 0; // a lookup is dropped if the session changed meanwhile
    const unsubscribe = onSessionChange((session) => {
      version += 1;
      email = session.user?.email ?? null;
      setUser(session.user);
    });

    async function check() {
      const asked = version;
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (asked !== version) return;
        const found = data.user?.email ?? null;
        if (email === undefined) {
          email = found;
          setUser(data.user);
        } else if (found !== email) {
          announceSession(data);
        }
      } catch {
        // Offline: keep what is on screen and try again on the next visit.
      }
    }

    // Catch sign-ins and sign-outs made in another tab or before going back.
    function recheck() {
      if (document.visibilityState === "visible") check();
    }
    check();
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("focus", recheck);
    window.addEventListener("pageshow", recheck);
    return () => {
      version += 1;
      unsubscribe();
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("focus", recheck);
      window.removeEventListener("pageshow", recheck);
    };
  }, []);

  async function logout() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) announceSession();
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
