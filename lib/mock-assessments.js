import { verify } from "./analysis.js";

export function mockAssessment(source, workflow) {
  return verify({
    relevant: true,
    stepId: "manager_signoff",
    summary: "Clarify where the notification decision is recorded.",
    rationale: "The manager approves closure using the investigation findings, and the sign-off includes a field for closure notes.",
    evidence: "including procedures for providing timely notification to individuals affected by an incident involving sensitive customer information",
    question: "Do closure notes capture the decision about notifying customers, or does another process record it?"
  }, source, workflow);
}
