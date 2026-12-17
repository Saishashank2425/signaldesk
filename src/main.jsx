import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { nextStatus, priorities, statuses } from "./rules.js";
import "./style.css";

async function request(method, path = "", body) {
  const response = await fetch("/api/incidents" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function ReportForm({ onReport, busy }) {
  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    if (await onReport(fields)) form.reset();
  }

  return (
    <form className="panel report" onSubmit={submit}>
      <h2>Report an incident</h2>
      <label>What happened?
        <input name="title" required maxLength={100} placeholder="Checkout is timing out" />
      </label>
      <label>Affected service
        <input name="service" required maxLength={40} placeholder="Payments API" />
      </label>
      <label>Priority
        <select name="priority" defaultValue="Medium">
          {priorities.map(priority => <option key={priority}>{priority}</option>)}
        </select>
      </label>
      <button disabled={busy}>+ Report incident</button>
    </form>
  );
}

function IncidentCard({ item, onAdvance, busy }) {
  const investigating = item.status === "Investigating";
  function advance(event) {
    event.preventDefault();
    const resolution = new FormData(event.currentTarget).get("resolution");
    onAdvance(item._id, { status: nextStatus[item.status], resolution });
  }

  return (
    <article className="panel">
      <div className="meta">
        <span className={item.status}>{item.status}</span>
        <strong className={item.priority}>{item.priority} priority</strong>
      </div>
      <h3>{item.title}</h3>
      <p>{item.service} · {new Date(item.createdAt).toLocaleString()}</p>
      {item.status === "Resolved" ? (
        <div className="note"><b>Fix</b> · {item.resolution}</div>
      ) : (
        <form onSubmit={advance}>
          {investigating && <label>What fixed it?
            <input name="resolution" required maxLength={300} placeholder="Describe the fix" />
          </label>}
          <button disabled={busy}>{investigating ? "Resolve incident" : "Start investigation →"}</button>
        </form>
      )}
    </article>
  );
}

function App() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("All");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    request("GET").then(setItems).catch(err => setError(err.message))
      .finally(() => setBusy(false));
  }, []);

  async function save(method, path, fields) {
    setBusy(true);
    setError("");
    try {
      const saved = await request(method, path, fields);
      if (method === "POST") setItems([saved, ...items]);
      else setItems(items.map(item => item._id === saved._id ? saved : item));
      setFilter("All");
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const visible = items.filter(item => filter === "All" || item.status === filter);
  return (
    <main>
      <header><strong><i>∿</i> SignalDesk</strong><span>Service operations</span></header>
      <h1>Incident board<span>.</span></h1>
      <p>Track service issues from the first report to the final fix.</p>
      <nav aria-label="Filter incidents">
        {["All", ...statuses].map(status => (
          <button key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>
            {status} <b>{status === "All" ? items.length : items.filter(item => item.status === status).length}</b>
          </button>
        ))}
      </nav>
      {error && <p role="alert">{error} <a href="/">Reload board</a></p>}
      <div className="layout">
        <ReportForm busy={busy} onReport={fields => save("POST", "", fields)} />
        <section aria-label="Incidents" aria-busy={busy}>
          {visible.map(item => <IncidentCard key={item._id} item={item} busy={busy}
            onAdvance={(id, fields) => save("PATCH", "/" + id, fields)} />)}
          {!visible.length && !error && <div className="panel empty">
            {busy ? "Loading incidents…" : items.length ? "No incidents in this view." : "Report your first incident to get started."}
          </div>}
        </section>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
