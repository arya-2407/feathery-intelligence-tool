import { verify } from "./analysis.js";

export function mockAssessment(source, workflow) {
  return verify({
    relevant: true,
    stepId: "settle",
    summary: "Review the two-business-day settlement estimate.",
    rationale: "When settled cash falls short, operations uses a two-day estimate for the stock sale to plan the withdrawal.",
    evidence: "from two business days after the trade date (T+2) to one (T+1)",
    question: "Should the checklist use one business day for covered sales starting May 28, 2024, while separately confirming the transfer timing?"
  }, source, workflow);
}
