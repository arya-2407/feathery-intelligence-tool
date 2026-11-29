import { redirect } from "next/navigation";
import examples from "../../lib/examples.json";
import { verify } from "../../lib/analysis";
import Assessment from "../assessment";
export const dynamic = "force-dynamic";
export default function Demo() {
  if (/^https?:\/\//i.test(process.env.DEMO_URL || "")) redirect(process.env.DEMO_URL);
  const source = examples[0];
  const result = verify({ relevant: true, workflow: "Compliance reviews", summary: "Customer information incidents enter the review workflow.",
    rationale: "The amendments address how registered advisers handle unauthorized access to customer information. A compliance reviewer may need to revisit how an incident moves from investigation to a notification decision.",
    evidence: "including procedures for providing timely notification to individuals affected by an incident involving sensitive customer information",
    question: "Where does your incident review record who assessed the need for customer notification?"
  }, source);
  return <main className="demo"><a href="/">← Publication desk</a><p><small>Sample alert · Federal Register · {source.date}</small></p><span className="tag">{result.status}</span><Assessment result={result}/><a className="link" href={source.url}>Read the official publication ↗</a></main>;
}
