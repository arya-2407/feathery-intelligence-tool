import { verify } from "./analysis.js";

export function mockAssessment(source, workflow) {
  return verify({
    verdict: "affected",
    overview: "The move to T+1 changes one settlement estimate in the sale path; the rest of the withdrawal is unaffected.",
    steps: [
      { stepId: "request", impact: "none", note: "Recording the amount, deadline and destination does not depend on the settlement cycle." },
      { stepId: "cash", impact: "none", note: "Comparing the settled balance with the request is the same under T+1." },
      { stepId: "sell", impact: "none", note: "Authorizing and placing the sale is unchanged; only its settlement timing moves." },
      { stepId: "settle", impact: "review", note: "The estimate assumes two business days, but covered trades settle in one from May 28, 2024." },
      { stepId: "approve", impact: "none", note: "Approval still waits for settled cash, which the custodian confirms either way." },
      { stepId: "send", impact: "none", note: "Releasing and confirming the transfer does not depend on the settlement cycle." },
    ],
    flagged: {
      stepId: "settle",
      stepQuote: "two business days after the stock sale",
      evidence: "from two business days after the trade date (T+2) to one (T+1)",
      summary: "The settlement estimate still assumes T+2.",
      rationale: "When settled cash falls short, operations plans the withdrawal around a two-business-day settlement estimate for the stock sale.",
      question: "Should the checklist use one business day for sales on or after May 28, 2024, while still confirming settled proceeds with the custodian?",
      revision: "The checklist estimates settlement one business day after the stock sale (T+1 for trades on or after May 28, 2024). Confirm settled proceeds with the custodian before release.",
      settlementDays: { current: 2, proposed: 1 },
    },
  }, source, workflow);
}
