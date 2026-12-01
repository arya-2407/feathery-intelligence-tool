"use client";
import { useEffect, useState } from "react";
import docs from "../lib/examples.json";
import Assessment from "./assessment";
const formatDate = date => new Intl.DateTimeFormat("en-US", { month:"short", day:"numeric", year:"numeric", timeZone:"UTC" }).format(new Date(date));
const storageKey = "regulatory-radar.mock.reviewed.v1";
export default function Workspace({ fixtures }) {
  const [id, select] = useState(docs[0].id);
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!fixtures) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setResults(Object.fromEntries(docs.filter(doc => saved.includes(doc.id)).map(doc => [doc.id, fixtures[doc.id]])));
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
    saveMock({ ...fixtures }, pending.length ? `Screened ${pending.length} previously unreviewed publication(s) · ${count} new alert(s).` : "All publications already reviewed. No new alerts.");
  }
  const current = docs.find(doc => doc.id === id);
  const result = results[id];
  async function analyzeSelected() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/analyze", {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({id})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResults(previous => ({...previous, [id]:data}));
    } catch (err) { setError(err.message || "Request failed. Try again."); }
    finally { setBusy(false); }
  }
  return <>
    {fixtures && <p className="mock-note">Three real publications with simulated assessments. Screen the set together or analyze one publication below.</p>}
    <div className="toolbar"><div><strong>{alertsOnly ? "Workflow alerts" : "Selected publications"}</strong><span>Federal Register · SEC</span></div>
      {fixtures && <button disabled={!ready} onClick={mockCheck}>Screen selected publications</button>}
    </div>
    {fixtures && <div className="mock-controls">
      <button aria-pressed={!alertsOnly} onClick={()=>setAlertsOnly(false)}>Publications ({docs.length})</button>
      <button aria-pressed={alertsOnly} onClick={()=>{setAlertsOnly(true); if (!results[id]?.relevant && alertDocs.length) select(alertDocs[0].id);}}>Alerts ({alertDocs.length})</button>
      <button disabled={!ready || !Object.keys(results).length} onClick={()=>{setAlertsOnly(false);select(docs[0].id);saveMock({}, "Mock reviews cleared.");}}>Reset mock</button>
    </div>}
    <div role="status">{notice}</div>
    {error && <p role="alert">{error}</p>}
    {!visible.length ? <p>No workflow alerts yet. Screen the selected publications to see relevant results.</p> :
    <div className="desk"><aside aria-label="Publications">{visible.map(doc=><button key={doc.id} className="row" aria-pressed={doc.id===id} onClick={()=>{select(doc.id);setError("");}} disabled={!!busy}><small>{formatDate(doc.date)}</small><b>{doc.title}</b><span>{doc.type === "Rule" ? "Final rule" : "Proposed rule"}{fixtures && results[doc.id] && (results[doc.id].relevant ? " · Alert" : " · Screened out")}</span></button>)}</aside>
    <article><div className="meta"><span className="tag">{current.type==="Rule"?"Final rule":"Proposed rule"}</span><small>{formatDate(current.date)}</small></div><h2>{current.title}</h2><a href={current.url} target="_blank" rel="noreferrer">Federal Register · {current.id} ↗</a>
    <details key={id}><summary>Official abstract</summary><p>{current.text}</p></details>
    <div aria-live="polite">{result && <Assessment result={result}/>}</div>
    <button className="primary" disabled={!!busy || (!!fixtures && !ready)} onClick={()=>fixtures ? saveMock({...results, [id]:fixtures[id]}, "Mock assessment saved.") : analyzeSelected()}>{busy?"Analyzing source…":result?"Analyze again":"Analyze workflow impact →"}</button></article></div>}</>;
}
