"use client";
import { useState } from "react";
import Assessment from "./assessment";

export default function Workspace({ workflow, source, fixture, showSample }) {
  const [result, setResult] = useState(showSample ? fixture : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const steps = workflow.steps;
  const flagged = steps.find(step => step.id === result?.stepId);
  async function review() {
    if (fixture) { setResult(fixture); return; }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: source.id })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      setResult(data);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <>
    <ol className="workflow" aria-label={workflow.name}>{steps.map(step => <li id={step.id} key={step.id} className={step === flagged ? "flagged" : ""}>
      <small>{step.owner}</small><h3>{step.label}</h3><p>{step.description}</p>
      <details><summary>Recorded fields</summary><ul>{step.fields.map(field => <li key={field}>{field}</li>)}</ul></details>
      {step.next.map(edge => <a className="edge" key={edge.to} href={"#" + edge.to}>{edge.condition} → {steps.find(node => node.id === edge.to).label}</a>)}
      {step === flagged && <strong>Flagged for review</strong>}
    </li>)}</ol>
    <article><div className="meta"><span className="tag">Final rule</span><small>SEC announcement · {source.date}</small></div>
      <h2>{source.title}</h2><a href={source.url} target="_blank" rel="noreferrer">Read the official publication ↗</a>
      <details><summary>Announcement excerpt</summary><blockquote>{source.text}</blockquote><p>Compliance date · {source.complianceDate}</p></details>
      <button className="primary" disabled={busy} onClick={review}>{busy ? "Analyzing workflow…" : result ? "Analyze again" : "Analyze workflow impact"}</button>
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite">{result && <Assessment result={result} step={flagged}/>}</div>
    </article>
  </>;
}
