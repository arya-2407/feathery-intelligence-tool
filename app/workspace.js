"use client";
import { useEffect, useRef, useState } from "react";

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const formatDate = iso => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// Split the workflow into a shared start, parallel branch lanes and a shared end.
function layout(workflow) {
  const byId = Object.fromEntries(workflow.steps.map(step => [step.id, step]));
  const walk = (id, prefix = []) => {
    const path = [...prefix, id];
    return byId[id].next.length ? byId[id].next.flatMap(edge => walk(edge.to, path)) : [path];
  };
  const paths = walk(workflow.start);
  const shortest = Math.min(...paths.map(path => path.length));
  let head = 0;
  while (head < shortest && paths.every(path => path[head] === paths[0][head])) head++;
  let tail = 0;
  while (tail < shortest - head && paths.every(path => path.at(-1 - tail) === paths[0].at(-1 - tail))) tail++;
  const branch = byId[paths[0][head - 1]];
  const after = paths[0].slice(paths[0].length - tail);
  const lanes = paths.map(path => {
    const ids = path.slice(head, path.length - tail);
    const edge = branch.next.find(item => item.to === (ids[0] ?? after[0]));
    return { condition: edge.condition, steps: ids.map(id => byId[id]) };
  }).sort((a, b) => b.steps.length - a.steps.length);
  return {
    before: paths[0].slice(0, head).map(id => byId[id]),
    lanes,
    after: after.map(id => byId[id]),
    order: [...paths[0].slice(0, head), ...lanes.flatMap(lane => lane.steps.map(step => step.id)), ...after],
  };
}

function Marked({ text, phrase, linked, onLink }) {
  const at = phrase ? text.replace(/\s+/g, " ").indexOf(phrase.replace(/\s+/g, " ")) : -1;
  if (at < 0) return text;
  const clean = text.replace(/\s+/g, " ");
  return <>{clean.slice(0, at)}<mark className={linked ? "linked" : ""} onMouseEnter={() => onLink(true)} onMouseLeave={() => onLink(false)}>{clean.slice(at, at + phrase.length)}<sup>1</sup></mark>{clean.slice(at + phrase.length)}</>;
}

const ICONS = {
  request: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/></>,
  cash: <><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12.5h2M3 10h18"/></>,
  sell: <><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></>,
  settle: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18M8 15h3"/></>,
  approve: <><path d="M12 21s7-3.5 7-9V6l-7-3-7 3v6c0 5.5 7 9 7 9z"/><path d="M9 12l2 2 4-4"/></>,
  send: <><path d="M21 3L3 10.5l7 3 3 7.5z"/><path d="M21 3L10 13.5"/></>,
};
const Icon = ({ id }) => <span className="icon" aria-hidden="true"><svg viewBox="0 0 24 24">{ICONS[id] || <circle cx="12" cy="12" r="6"/>}</svg></span>;

function Step({ step, state, quote, description, linked, onLink, nodeRef, open, onToggle }) {
  const badge = { scanning: "Robin is checking…", checked: "Robin: no impact", flagged: "Flagged by Robin", updated: "Updated" }[state];
  const expanded = open || state === "flagged" || state === "updated";
  return <li ref={nodeRef} className={"step " + (state || "") + (expanded ? " expanded" : "")}>
    <button className="step-head" aria-expanded={expanded} onClick={onToggle}>
      <Icon id={step.id}/><span className="step-title"><small>{step.owner}</small><h3>{step.label}</h3></span>
      {badge && <span className="badge">{badge}</span>}
    </button>
    {expanded && <div className="step-body">
      <p><Marked text={description} phrase={quote} linked={linked} onLink={onLink}/></p>
      <ul className="fields">{step.fields.map(field => <li key={field}>{field}</li>)}</ul>
    </div>}
  </li>;
}

function Timeline({ applied }) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const marks = { Wed: "Sale", Thu: "T+1", Fri: "Closing" };
  const estimate = applied ? "Thu" : "Fri";
  return <div className="timeline">
    <div className="timeline-head"><small>A Wednesday sale, after May 28, 2024</small><em>Checklist estimate</em></div>
    <ol>{days.map(day => <li key={day} className={[marks[day] && "marked", day === estimate && "estimate"].filter(Boolean).join(" ")}>
      <b>{day}</b><span>{marks[day] || "\u00a0"}</span>
    </li>)}</ol>
    <p>{applied
      ? "The checklist now expects proceeds Thursday, a business day before closing."
      : "The checklist expects proceeds Friday, the closing day itself. Under T+1 they settle Thursday."}</p>
  </div>;
}

export default function Workspace({ workflow, source, fixture }) {
  const { before, lanes, after, order } = layout(workflow);
  const [phase, setPhase] = useState("idle");
  const [active, setActive] = useState(-1);
  const [result, setResult] = useState(null);
  const [applied, setApplied] = useState(false);
  const [linked, setLinked] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const nodes = useRef({});
  const flagged = result?.relevant ? workflow.steps.find(step => step.id === result.stepId) : null;

  useEffect(() => {
    if (phase === "done" && flagged) nodes.current[flagged.id]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [phase, flagged]);

  async function check() {
    setPhase("scanning"); setResult(null); setApplied(false); setError("");
    const fast = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const request = fixture ? Promise.resolve(fixture) : fetch("/api/analyze", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: source.id })
    }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysis failed.");
      return data;
    });
    let settled = false;
    request.finally(() => { settled = true; }).catch(() => {});
    try {
      for (let i = 0; i < order.length || !settled; i++) {
        setActive(i % order.length);
        await wait(fast ? 60 : 420);
      }
      setResult(await request);
      setPhase("done");
    } catch (err) { setError(err.message); setPhase("idle"); }
    finally { setActive(-1); }
  }

  function stateOf(step) {
    if (phase === "scanning") {
      const index = order.indexOf(step.id);
      return index === active ? "scanning" : index < active ? "checked" : "";
    }
    if (phase !== "done") return "";
    if (step === flagged) return applied ? "updated" : "flagged";
    return "checked";
  }

  const renderStep = step => <Step key={step.id} step={step} state={stateOf(step)} linked={linked} onLink={setLinked}
    open={open === step.id} onToggle={() => setOpen(open === step.id ? null : step.id)}
    nodeRef={el => { nodes.current[step.id] = el; }}
    quote={step === flagged && !applied ? result.stepQuote : null}
    description={step === flagged && applied ? result.revision : step.description}/>;
  const scanning = phase === "scanning";
  const current = scanning ? workflow.steps.find(step => step.id === order[active]) : null;
  const stage = phase === "idle" ? 0 : scanning ? 1 : flagged && !applied ? 2 : 3;
  const caption = phase === "idle"
    ? "The SEC just finalized T+1 settlement. Does it affect this withdrawal workflow?"
    : scanning
      ? `Robin is reading each step against the release… (${order.indexOf(current.id) + 1} of ${order.length}: ${current.label})`
      : !flagged
        ? "Robin found no step affected by this release."
        : !applied
          ? `1 of ${order.length} steps relies on an outdated assumption. Hover a highlight to see the source.`
          : "Done. The step now uses T+1, and the change cites the SEC release.";
  const stages = ["New SEC rule", "Robin checks your workflow", "Update the step"];

  return <>
  <section className="guide">
    <p className="pitch">Robin reads every new SEC release and flags the workflow steps it affects, with the exact sentence as evidence.</p>
    <div className="guide-row">
      <ol className="stepper">{stages.map((label, i) => <li key={label} className={i < stage ? "done" : i === stage ? "active" : ""} aria-current={i === stage ? "step" : undefined}>
        <span className="num">{i < stage ? "✓" : i + 1}</span>{label}
      </li>)}</ol>
      <p className="caption" role="status" aria-live="polite">{caption}</p>
    </div>
  </section>
  <div className="desk">
    <section className="canvas" aria-label={workflow.name}>
      <div className="canvas-head">
        <div><small>Workflow · {workflow.steps.length} steps</small><h2>{workflow.name}</h2></div>
        <p>{workflow.scenario}</p>
      </div>
      <ol className="flow">
        {before.map(renderStep)}
        <li className="branch">
          {lanes.map(lane => <div key={lane.condition} className={"lane" + (lane.steps.length ? "" : " skip")}>
            <span className="condition">{lane.condition}</span>
            {lane.steps.length ? <ol className="flow">{lane.steps.map(renderStep)}</ol> : <p className="skip-note">Goes straight to {after[0].label.toLowerCase()}</p>}
          </div>)}
        </li>
        {after.map(renderStep)}
      </ol>
    </section>

    <aside className="panel">
      <article className={"publication" + (phase === "done" ? " compact" : "")}>
        <div className="pub-head"><span className="tag">Final rule</span><small>SEC · Release {source.id}</small><a className="source" href={source.url} target="_blank" rel="noreferrer">Official publication ↗</a></div>
        <h2>{source.title}</h2>
        <p className="pub-dates">Published {formatDate(source.date)} · Compliance from <b>{formatDate(source.complianceDate)}</b></p>
        <blockquote>“…<Marked text={source.text} phrase={flagged ? result.evidence : null} linked={linked} onLink={setLinked}/>…”</blockquote>
        {phase !== "done" && <button className="primary" disabled={scanning} onClick={check}>{scanning ? "Robin is checking…" : "Check this workflow with Robin"}</button>}
        {error && <p role="alert">{error}</p>}
      </article>

      {phase === "done" && result && <section className={"finding" + (applied ? " applied" : "")} aria-live="polite">
        {flagged ? <>
          <small>{applied ? "Updated" : "Needs review"} · {flagged.label} · {flagged.owner}</small>
          <h2>{applied ? "The checklist now uses T+1." : result.summary}</h2>
          {flagged.id === "settle" ? <Timeline applied={applied}/> : !applied && <p>{result.rationale}</p>}
          {!applied && <><h3>Question for {flagged.owner.toLowerCase()}</h3><p>{result.question}</p></>}
          <div className="actions">
            {applied
              ? <><span className="cite">Change cites SEC release {source.id}</span><button className="ghost" onClick={() => setApplied(false)}>Undo</button></>
              : <><button className="primary" onClick={() => setApplied(true)}>Apply update to step</button><button className="ghost" onClick={check}>Check again</button></>}
          </div>
        </> : <>
          <small>No impact found</small>
          <h2>No step needs review.</h2>
          <p>{result.rationale}</p>
          <button className="ghost" onClick={check}>Check again</button>
        </>}
      </section>}
    </aside>
  </div>
  </>;
}
