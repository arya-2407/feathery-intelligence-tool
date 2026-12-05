import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verify } from "../lib/analysis.js";
import { mockAssessment } from "../lib/mock-assessments.js";

const read = name => JSON.parse(readFileSync(new URL("../lib/" + name + ".json", import.meta.url)));
const source = read("publication");
const workflow = read("workflow");
test("cash and sale paths merge at approval and terminate without cycles", () => {
  function paths(id, prefix = []) {
    assert.ok(!prefix.includes(id));
    const step = workflow.steps.find(item => item.id === id);
    assert.ok(step);
    const path = [...prefix, id];
    return step.next.length ? step.next.flatMap(edge => paths(edge.to, path)) : [path];
  }
  assert.deepEqual(paths(workflow.start), [
    ["request", "cash", "approve", "send"],
    ["request", "cash", "sell", "settle", "approve", "send"]
  ]);
});
test("accept the mock and a no-impact assessment", () => {
  const sample = mockAssessment(source, workflow);
  assert.equal(sample.flagged.stepId, "settle");
  const clear = verify({ ...sample, verdict: "no_impact", flagged: null, steps: sample.steps.map(step => ({ ...step, impact: "none" })) }, source, workflow);
  assert.equal(clear.flagged, null);
});
test("the flagged step is always marked for review", () => {
  const sample = mockAssessment(source, workflow);
  const result = verify({ ...sample, steps: sample.steps.map(step => ({ ...step, impact: "none" })) }, source, workflow);
  assert.equal(result.steps.find(step => step.stepId === "settle").impact, "review");
});
test("reject invented steps, incomplete reviews, mismatched verdicts and unsupported quotes", () => {
  const sample = mockAssessment(source, workflow);
  const flag = changes => ({ ...sample, flagged: { ...sample.flagged, ...changes } });
  assert.throws(() => verify(flag({ stepId: "other" }), source, workflow));
  assert.throws(() => verify({ ...sample, steps: sample.steps.slice(1) }, source, workflow));
  assert.throws(() => verify({ ...sample, steps: [...sample.steps, { stepId: "other", impact: "none", note: "x" }] }, source, workflow));
  assert.throws(() => verify({ ...sample, verdict: "no_impact" }, source, workflow));
  assert.throws(() => verify(flag({ evidence: "Invented passage" }), source, workflow));
  assert.throws(() => verify(flag({ stepQuote: "Invented step text" }), source, workflow));
  assert.throws(() => verify(flag({ settlementDays: { current: 2, proposed: 9 } }), source, workflow));
});
test("the quoted evidence comes from the full release text", () => {
  assert.ok(source.text.split("\n\n").length >= 5);
  assert.ok(source.text.includes(mockAssessment(source, workflow).flagged.evidence));
});
