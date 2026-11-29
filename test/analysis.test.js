import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verify } from "../lib/analysis.js";
const docs = JSON.parse(readFileSync(new URL("../lib/examples.json", import.meta.url)));
for (const [i, doc] of docs.entries()) {
  test("validate assessment for " + doc.id, () => {
    const assessment = { relevant: i !== 2, evidence: doc.text.slice(0, 100), rationale: "Reason for review" };
    if (assessment.relevant) Object.assign(assessment, { workflow: "Compliance reviews", question: "Who owns the review?", summary: "Incident response" });
    const verified = verify(assessment, doc);
    assert.equal(verified.status, i === 1 ? "Proposed rule" : "Final rule");
    assert.equal(verified.relevant, i !== 2);
    assert.throws(() => verify({ ...assessment, evidence: "Invented passage" }, doc));
  });
}
