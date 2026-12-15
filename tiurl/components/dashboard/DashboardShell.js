"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

const DashboardContext = createContext(null);

export function useDashboard() {
  return useContext(DashboardContext);
}

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/#account");
        return;
      }
      const next = await res.json();
      if (!res.ok) throw new Error(next.message || "Dashboard could not be loaded.");
      setData(next);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
  }

  const pageName = pathname === "/dashboard" ? "Dashboard" : pathname.startsWith("/dashboard/urls") ? "URLs" : "Profile";
  const items = [
    { href: "/dashboard", label: "Dashboard", icon: "D", active: pathname === "/dashboard" },
    { href: "/dashboard/urls", label: "URLs", icon: "U", active: pathname.startsWith("/dashboard/urls") },
    { href: "/dashboard/profile", label: "Profile", icon: "P", active: pathname.startsWith("/dashboard/profile") },
  ];

  return (
    <DashboardContext.Provider value={{ data, refresh, loading }}>
      <div className="dashboard-shell">
        <aside className="dash-sidebar">
          <Link className="dash-brand" href="/">TIURL<span>.IN</span></Link>
          <div className="dash-plan">{data?.user?.plan || "free"} plan</div>
          <nav className="dash-nav" aria-label="Dashboard navigation">
            {items.map((item) => (
              <Link className={item.active ? "dash-nav-item active" : "dash-nav-item"} href={item.href} key={item.href}>
                <span className="dash-nav-icon">{item.icon}</span>{item.label}
              </Link>
            ))}
            <button className="dash-nav-item dash-logout" type="button" onClick={logout}>
              <span className="dash-nav-icon">X</span>Logout
            </button>
          </nav>
          <div className="dash-sidebar-foot">Versalence AI</div>
        </aside>
        <div className="dash-workspace">
          <header className="dash-topbar">
            <div>
              <span className="dash-breadcrumb">Account / {pageName}</span>
              <h1>{pageName}</h1>
            </div>
            <div className="dash-user">
              <span>{data?.user?.email || "loading account…"}</span>
              <span className="dash-avatar">{(data?.user?.name || data?.user?.email || "T").charAt(0).toUpperCase()}</span>
            </div>
          </header>
          <main className="dash-content">
            {loading ? <div className="dash-loading">Loading your workspace…</div> : error ? <div className="dash-error">{error}</div> : children}
          </main>
        </div>
      </div>
    </DashboardContext.Provider>
  );
}
