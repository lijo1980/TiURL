"use client";

import { useEffect, useState } from "react";
import CopyButton from "./CopyButton";

function date(value) {
  return value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never";
}

export default function ApiKeyManager() {
  const [keys, setKeys] = useState([]);
  const [newKey, setNewKey] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/auth/api-keys");
    const data = await res.json();
    if (res.ok) setKeys(data.keys);
    else setError("Could not load API keys.");
  }

  useEffect(() => {
    load();
  }, []);

  async function createKey(name = "Dashboard") {
    const res = await fetch("/api/auth/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error("Could not create the API key.");
    setNewKey(data.key);
    return data;
  }

  async function create() {
    setBusy("create");
    setError("");
    try {
      await createKey();
      await load();
    } catch (keyError) {
      setError(keyError.message);
    } finally {
      setBusy("");
    }
  }

  async function rotate(key) {
    setBusy(`rotate-${key.id}`);
    setError("");
    try {
      await createKey(`${key.name} rotation`);
      await fetch("/api/auth/api-keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: key.id }),
      });
      await load();
    } catch (keyError) {
      setError(keyError.message);
    } finally {
      setBusy("");
    }
  }

  async function revoke(key) {
    setBusy(`revoke-${key.id}`);
    setError("");
    try {
      await fetch("/api/auth/api-keys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: key.id }),
      });
      await load();
    } catch {
      setError("Could not revoke the API key.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="dash-panel">
      <div className="dash-panel-head">
        <h2>API keys</h2>
        <button className="dash-secondary" type="button" onClick={create} disabled={busy === "create"}>{busy === "create" ? "Creating…" : "Create key"}</button>
      </div>
      {newKey && (
        <div className="api-key-result dashboard-new-key">
          <span>Copy the new key now. It is shown only once. Update your integrations before revoking the old key.</span>
          <code>{newKey}</code>
          <CopyButton text={newKey} label="copy key" />
        </div>
      )}
      {error && <div className="dash-error">{error}</div>}
      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead><tr><th>Name</th><th>Prefix</th><th>Created</th><th>Last used</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {keys.map((key) => (
              <tr key={key.id}>
                <td>{key.name}</td>
                <td><code>{key.prefix}…</code></td>
                <td>{date(key.created_at)}</td>
                <td>{date(key.last_used_at)}</td>
                <td><span className={`dash-status ${key.revoked_at ? "revoked" : "active"}`}>{key.revoked_at ? "revoked" : "active"}</span></td>
                <td>
                  {!key.revoked_at && (
                    <div className="dash-action-group">
                      <button className="dash-secondary" type="button" onClick={() => rotate(key)} disabled={Boolean(busy)}>{busy === `rotate-${key.id}` ? "Rotating…" : "Rotate"}</button>
                      <button className="dash-danger" type="button" onClick={() => revoke(key)} disabled={Boolean(busy)}>{busy === `revoke-${key.id}` ? "Revoking…" : "Revoke"}</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {keys.length === 0 && <div className="dash-empty">No API keys yet.</div>}
      </div>
    </section>
  );
}
