import { verify } from "./analysis.js";

export function mockAssessment(source, workflow) {
  return verify({
    relevant: true,
    stepId: "settle",
    stepQuote: "two business days after the stock sale",
    summary: "The settlement estimate still assumes T+2.",
    rationale: "When settled cash falls short, operations plans the withdrawal around a two-business-day settlement estimate for the stock sale.",
    evidence: "from two business days after the trade date (T+2) to one (T+1)",
    question: "Should the checklist use one business day for sales on or after May 28, 2024, while still confirming settled proceeds with the custodian?",
    revision: "The checklist estimates settlement one business day after the stock sale (T+1 for trades on or after May 28, 2024). Confirm settled proceeds with the custodian before release."
  }, source, workflow);
}
