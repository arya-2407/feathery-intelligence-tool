"use client";
import { useEffect, useState } from "react";
import examples from "../lib/examples.json";
import Assessment from "./assessment";
const formatDate = date => new Intl.DateTimeFormat("en-US", { month:"short", day:"numeric", year:"numeric", timeZone:"UTC" }).format(new Date(date));
const storageKey = "regulatory-radar.mock.reviewed.v1";
export default function Workspace({ fixtures }) {
  const [docs, setDocs] = useState(examples);
  const [id, select] = useState(examples[0].id);
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(false);
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!fixtures) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setResults(Object.fromEntries(examples.filter(doc => saved.includes(doc.id)).map(doc => [doc.id, fixtures[doc.id]])));
    } catch { setNotice("Saved mock reviews could not be restored."); }
    setReady(true);
  }, [fixtures]);
  const alertDocs = docs.filter(doc => results[doc.id]?.relevant);
  const visible = alertsOnly ? alertDocs : docs;
  function saveMock(next, message) {
    setResults(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.keys(next)));
      setNotice(message);
    } catch { setNotice(message + " Browser storage is unavailable; reviews will last for this session."); }
  }
  function mockCheck() {
    const pending = docs.filter(doc => !results[doc.id]);
    const count = pending.filter(doc => fixtures[doc.id].relevant).length;
    saveMock({ ...fixtures }, pending.length ? `Screened ${pending.length} new publication(s) · ${count} new alert(s).` : "All publications already reviewed. No new alerts.");
  }
  const current = docs.find(doc => doc.id === id);
  const result = results[id];
  async function load(action) {
    setBusy(action); setError("");
    try {
      const response = action === "refresh" ? await fetch("/api/sources") : await fetch("/api/analyze", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({id})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (action === "refresh") {
        if (!data.length) throw new Error("No recent publications with abstracts were found.");
        setDocs(data); select(data.some(d => d.id === id) ? id : data[0].id); setLive(true);
      } else setResults(previous => ({...previous, [id]:data}));
    } catch (err) { setError(err.message || "Request failed. Try again."); }
    finally { setBusy(""); }
  }
  return <>
    {fixtures && <p className="mock-note">Three real publications with simulated assessments. Run a mock check to screen every unreviewed item.</p>}
    <div className="toolbar"><div><strong>{alertsOnly ? "Workflow alerts" : live ? "Latest publications" : "Selected publications"}</strong><span>Federal Register · SEC</span></div>
      <button disabled={!!busy || (!!fixtures && !ready)} onClick={fixtures ? mockCheck : ()=>load("refresh")}>{fixtures ? "Run mock check" : busy==="refresh" ? "Checking…" : "Check latest ↓"}</button>
    </div>
    {fixtures && <div className="mock-controls">
      <button aria-pressed={!alertsOnly} onClick={()=>setAlertsOnly(false)}>Publications ({docs.length})</button>
      <button aria-pressed={alertsOnly} onClick={()=>{setAlertsOnly(true); if (!results[id]?.relevant && alertDocs.length) select(alertDocs[0].id);}}>Alerts ({alertDocs.length})</button>
      <button disabled={!ready || !Object.keys(results).length} onClick={()=>{setAlertsOnly(false);select(examples[0].id);saveMock({}, "Mock reviews cleared.");}}>Reset mock</button>
    </div>}
    <div role="status">{notice}</div>
    {error && <p role="alert">{error}</p>}
    {!visible.length ? <p>No workflow alerts yet. Run a mock check or analyze an individual publication.</p> :
    <div className="desk"><aside aria-label="Publications">{visible.map(doc=><button key={doc.id} className="row" aria-pressed={doc.id===id} onClick={()=>{select(doc.id);setError("");}} disabled={!!busy}><small>{formatDate(doc.date)}</small><b>{doc.title}</b><span>{doc.type === "Rule" ? "Final rule" : "Proposed rule"}{fixtures && results[doc.id] && (results[doc.id].relevant ? " · Alert" : " · Screened out")}</span></button>)}</aside>
    <article><div className="meta"><span className="tag">{current.type==="Rule"?"Final rule":"Proposed rule"}</span><small>{formatDate(current.date)}</small></div><h2>{current.title}</h2><a href={current.url} target="_blank" rel="noreferrer">Federal Register · {current.id} ↗</a>
    <details key={id}><summary>Official abstract</summary><p>{current.text}</p></details>
    <div aria-live="polite">{result && <Assessment result={result}/>}</div>
    <button className="primary" disabled={!!busy || (!!fixtures && !ready)} onClick={()=>fixtures ? saveMock({...results, [id]:fixtures[id]}, "Mock assessment saved.") : load("analyze")}>{busy==="analyze"?"Analyzing source…":result?"Analyze again":"Analyze workflow impact →"}</button></article></div>}</>;
}
