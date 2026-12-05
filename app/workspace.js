"use client";
import { useEffect, useRef, useState } from "react";

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const sentences = text => text.split(/\n+/).flatMap(para => para.split(/(?<=[.!?])\s+(?=[A-Z“"])/));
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

function Step({ step, state, quote, description, note, linked, onLink, nodeRef, open, onToggle }) {
  const badge = { scanning: "Reading…", read: "Read", checked: "Radar: no impact", review: "Radar: worth a look", flagged: "Flagged by Radar", updated: "Updated" }[state];
  const expanded = open || state === "flagged" || state === "updated";
  return <li ref={nodeRef} className={"step " + (state || "") + (expanded ? " expanded" : "")}>
    <button className="step-head" aria-expanded={expanded} onClick={onToggle}>
      <Icon id={step.id}/><span className="step-title"><small>{step.owner}</small><h3>{step.label}</h3></span>
      {badge && <span className="badge">{badge}</span>}
    </button>
    {expanded && <div className="step-body">
      <p><Marked text={description} phrase={quote} linked={linked} onLink={onLink}/></p>
      {note && state !== "updated" && state !== "flagged" && <p className="radar-note"><b>Radar</b> {note}</p>}
      <ul className="fields">{step.fields.map(field => <li key={field}>{field}</li>)}</ul>
    </div>}
  </li>;
}

// A sale on Wednesday; closing is Friday. Settlement days come from the assessment.
function Timeline({ applied, days, after }) {
  const sale = 2, closing = 4;
  const at = n => Math.min(sale + n, closing);
  const current = at(days.current), proposed = at(days.proposed);
  const estimate = applied ? proposed : current;
  const marks = { [sale]: "Sale", [proposed]: `T+${days.proposed}`, [closing]: "Closing" };
  const gap = closing - proposed;
  return <div className="timeline">
    <div className="timeline-head"><small>A Wednesday sale, after {formatDate(after)}</small><em>Checklist estimate</em></div>
    <ol>{DAYS.map((day, i) => <li key={day} className={[marks[i] && "marked", i === estimate && "estimate"].filter(Boolean).join(" ")}>
      <b>{day}</b><span>{marks[i] || "\u00a0"}</span>
    </li>)}</ol>
    <p>{applied
      ? `The checklist now expects proceeds ${DAY_NAMES[proposed]}${gap > 0 ? `, ${gap} business day${gap > 1 ? "s" : ""} before closing` : ""}.`
      : `The checklist expects proceeds ${DAY_NAMES[current]}${current === closing ? ", the closing day itself" : ""}. Under T+${days.proposed} they settle ${DAY_NAMES[proposed]}.`}</p>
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
  const [elapsed, setElapsed] = useState(0);
  const nodes = useRef({});
  const finding = result?.flagged ?? null;
  const flagged = finding ? workflow.steps.find(step => step.id === finding.stepId) : null;
  const assessed = id => result?.steps.find(item => item.stepId === id);
  const reviewCount = result ? result.steps.filter(item => item.impact === "review").length : 0;
  const days = finding?.settlementDays;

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
    const started = Date.now();
    setElapsed(0);
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    // One pass over the steps, paced like a real read. A live answer takes ~15-30s, so each step
    // gets ~2.5s; once the answer is in, the remaining steps finish quickly. No looping.
    const stepMs = fast ? 60 : fixture ? 420 : 2500;
    try {
      for (let i = 0; i < order.length; i++) {
        setActive(i);
        await wait(settled ? Math.min(stepMs, 180) : stepMs);
      }
      setActive(order.length);
      setResult(await request);
      setPhase("done");
    } catch (err) { setError(err.message); setPhase("idle"); }
    finally { setActive(-1); clearInterval(timer); }
  }

  function stateOf(step) {
    if (phase === "scanning") {
      const index = order.indexOf(step.id);
      return index === active ? "scanning" : index < active ? "read" : "";
    }
    if (phase !== "done") return "";
    if (step === flagged) return applied ? "updated" : "flagged";
    return assessed(step.id)?.impact === "review" ? "review" : "checked";
  }

  const renderStep = step => <Step key={step.id} step={step} state={stateOf(step)} linked={linked} onLink={setLinked}
    open={open === step.id} onToggle={() => setOpen(open === step.id ? null : step.id)}
    nodeRef={el => { nodes.current[step.id] = el; }}
    note={phase === "done" ? assessed(step.id)?.note : null}
    quote={step === flagged && !applied ? finding.stepQuote : null}
    description={step === flagged && applied ? finding.revision : step.description}/>;
  const scanning = phase === "scanning";
  const current = scanning && active < order.length ? workflow.steps.find(step => step.id === order[active]) : null;
  const stage = phase === "idle" ? 0 : scanning ? 1 : flagged && !applied ? 2 : 3;
  const caption = phase === "idle"
    ? "The SEC just finalized T+1 settlement. Does it affect this withdrawal workflow?"
    : scanning
      ? current
        ? `Radar is reading step ${active + 1} of ${order.length}: ${current.label}…`
        : `Radar has read all ${order.length} steps and is weighing them against the release… ${elapsed}s`
      : !flagged
        ? "Radar found no step affected by this release."
        : !applied
          ? `${reviewCount} of ${order.length} steps ${reviewCount === 1 ? "needs" : "need"} review. Open any step to see Radar's reasoning.`
          : `Done. The step ${days ? `now uses T+${days.proposed}` : "is updated"}, and the change cites the SEC release.`;
  // Show the sentence Radar cited, or the release's lead sentence before a check.
  const all = sentences(source.text);
  const quoted = (finding && all.find(line => line.replace(/\s+/g, " ").includes(finding.evidence.replace(/\s+/g, " ")))) || all[0];
  const stages = ["New SEC rule", "Radar checks your workflow", "Update the step"];

  return <>
  <section className="guide">
    <p className="pitch">Radar reads every new SEC release and flags the workflow steps it affects, with the exact sentence as evidence.</p>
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
        <blockquote>“<Marked text={quoted} phrase={finding?.evidence} linked={linked} onLink={setLinked}/>”</blockquote>
        {phase !== "done" && <button className="primary" disabled={scanning} onClick={check}>{scanning ? "Radar is checking…" : "Check this workflow with Radar"}</button>}
        {error && <p role="alert">{error}</p>}
      </article>

      {phase === "done" && result && <section className={"finding" + (applied ? " applied" : "")} aria-live="polite">
        {flagged ? <>
          <small>{applied ? "Updated" : "Needs review"} · {flagged.label} · {flagged.owner}</small>
          <h2>{applied ? (days ? `The checklist now uses T+${days.proposed}.` : "Step updated.") : finding.summary}</h2>
          {days ? <Timeline applied={applied} days={days} after={source.complianceDate}/> : !applied && <p>{finding.rationale}</p>}
          {!applied && <><h3>Question for {flagged.owner.toLowerCase()}</h3><p>{finding.question}</p></>}
          <div className="actions">
            {applied
              ? <><span className="cite">Change cites SEC release {source.id}</span><button className="ghost" onClick={() => setApplied(false)}>Undo</button></>
              : <><button className="primary" onClick={() => setApplied(true)}>Apply update to step</button><button className="ghost" onClick={check}>Check again</button></>}
          </div>
        </> : <>
          <small>No impact found</small>
          <h2>No step needs review.</h2>
          <p>{result.overview}</p>
          <button className="ghost" onClick={check}>Check again</button>
        </>}
      </section>}
    </aside>
  </div>
  </>;
}
