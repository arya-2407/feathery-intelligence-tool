import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verify } from "../lib/analysis.js";
import { mockAssessment } from "../lib/mock-assessments.js";

const read = name => JSON.parse(readFileSync(new URL("../lib/" + name + ".json", import.meta.url)));
const source = read("publication");
const workflow = read("workflow");
test("the demo path visits every step once", () => {
  const visited = new Set();
  for (let id = workflow.start; id; ) {
    assert.ok(!visited.has(id));
    visited.add(id);
    const step = workflow.steps.find(item => item.id === id);
    assert.ok(step);
    id = step.next;
  }
  assert.equal(visited.size, workflow.steps.length);
});
test("accept any defined step with source evidence, or no match", () => {
  const sample = mockAssessment(source, workflow);
  for (const step of workflow.steps) {
    assert.equal(verify({...sample, stepId:step.id}, source, workflow).stepId, step.id);
  }
  assert.equal(verify({relevant:false, rationale:"No concrete connection.", evidence:sample.evidence}, source, workflow).relevant, false);
});
test("reject invented step IDs and unsupported quotes", () => {
  const sample = mockAssessment(source, workflow);
  assert.throws(() => verify({...sample, stepId:"other"}, source, workflow));
  assert.throws(() => verify({...sample, evidence:"Invented passage"}, source, workflow));
});
