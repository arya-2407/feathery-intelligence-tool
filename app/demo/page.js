import { redirect } from "next/navigation";
import examples from "../../lib/examples.json";
import { mockAssessment } from "../../lib/mock-assessments";
import Assessment from "../assessment";
export const dynamic = "force-dynamic";
export default function Demo() {
  if (/^https?:\/\//i.test(process.env.DEMO_URL || "")) redirect(process.env.DEMO_URL);
  const source = examples[0];
  const result = mockAssessment(source);
  return <main className="demo"><a href="/">← Publication desk</a><p><small>Sample alert · Federal Register · {source.date}</small></p><span className="tag">{result.status}</span><Assessment result={result}/><a className="link" href={source.url}>Read the official publication ↗</a></main>;
}
