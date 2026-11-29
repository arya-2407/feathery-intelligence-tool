import { verify } from "./analysis.js";

const fixtures = {
  "2024-11116": {
    relevant: true,
    workflow: "Compliance reviews",
    summary: "Review how incident investigations reach a notification decision.",
    rationale: "The adopted amendments address how registered advisers handle unauthorized access to customer information. The incident review process is a concrete place to check who evaluates notification and records the decision.",
    evidence: "including procedures for providing timely notification to individuals affected by an incident involving sensitive customer information",
    question: "Where does your incident review record who assessed the need for customer notification?"
  },
  "2023-05774": {
    relevant: true,
    workflow: "Client disclosures",
    summary: "Track the proposed customer notification procedure.",
    rationale: "The proposal would address notice to individuals affected by certain incidents. A reviewer could identify which disclosure workflow would handle that notice if adopted.",
    evidence: "including procedures for providing timely notification to individuals affected by an incident involving sensitive customer information",
    question: "Which team would prepare and approve a customer notice if this proposal were adopted?"
  },
  "2024-08091": {
    relevant: false,
    rationale: "The abstract describes a filing manual update and gives no specific change to the wealth-management workflows being screened.",
    evidence: "EDGAR Release 24.1 will be deployed in the EDGAR system on March 18, 2024."
  }
};

export function mockAssessment(source) {
  return verify(fixtures[source.id], source);
}
