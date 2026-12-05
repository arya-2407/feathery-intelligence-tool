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
test("accept any defined step with source evidence, or no match", () => {
  const sample = mockAssessment(source, workflow);
  for (const step of workflow.steps) {
    const stepQuote = step.description.split(" ").slice(0, 3).join(" ");
    assert.equal(verify({...sample, stepId:step.id, stepQuote}, source, workflow).stepId, step.id);
  }
  assert.equal(verify({relevant:false, rationale:"No concrete connection.", evidence:sample.evidence}, source, workflow).relevant, false);
});
test("reject invented step IDs and unsupported quotes", () => {
  const sample = mockAssessment(source, workflow);
  assert.throws(() => verify({...sample, stepId:"other"}, source, workflow));
  assert.throws(() => verify({...sample, evidence:"Invented passage"}, source, workflow));
  assert.throws(() => verify({...sample, stepQuote:"Invented step text"}, source, workflow));
});
