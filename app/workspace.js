"use client";
import { useState } from "react";
import examples from "../lib/examples.json";
import Assessment from "./assessment";
const formatDate = date => new Intl.DateTimeFormat("en-US", { month:"short", day:"numeric", year:"numeric", timeZone:"UTC" }).format(new Date(date));
export default function Workspace() {
  const [docs, setDocs] = useState(examples);
  const [id, select] = useState(examples[0].id);
  const [results, setResults] = useState({});
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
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
  return <><div className="toolbar"><div><strong>{live ? "Latest publications" : "Selected publications"}</strong><span>Federal Register · SEC</span></div><button disabled={!!busy} onClick={()=>load("refresh")}>{busy==="refresh"?"Checking…":"Check latest ↓"}</button></div>
    {error && <p role="alert">{error}</p>}
    <div className="desk"><aside aria-label="Publications">{docs.map(doc=><button key={doc.id} className="row" aria-pressed={doc.id===id} onClick={()=>{select(doc.id);setError("");}} disabled={!!busy}><small>{formatDate(doc.date)}</small><b>{doc.title}</b><span>{doc.type === "Rule" ? "Final rule" : "Proposed rule"}</span></button>)}</aside>
    <article><div className="meta"><span className="tag">{current.type==="Rule"?"Final rule":"Proposed rule"}</span><small>{formatDate(current.date)}</small></div><h2>{current.title}</h2><a href={current.url} target="_blank" rel="noreferrer">Federal Register · {current.id} ↗</a>
    <details key={id}><summary>Official abstract</summary><p>{current.text}</p></details>
    <div aria-live="polite">{result && <Assessment result={result}/>}</div>
    <button className="primary" disabled={!!busy} onClick={()=>load("analyze")}>{busy==="analyze"?"Analyzing source…":result?"Analyze again":"Analyze workflow impact →"}</button></article></div></>;
}
