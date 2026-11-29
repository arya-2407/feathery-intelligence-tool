import Workspace from "./workspace";
import examples from "../lib/examples.json";
import { mockAssessment } from "../lib/mock-assessments";

export default async function Home({ searchParams }) {
  const mode = (await searchParams).mode;
  const mock = mode === "mock" || (mode !== "live" && !process.env.OPENAI_API_KEY);
  const fixtures = mock ? Object.fromEntries(examples.map(doc => [doc.id, mockAssessment(doc)])) : null;
  return <main>
    <div className="intro"><div><small>Regulatory intelligence</small><h1>Publication desk</h1><p>Screen SEC publications for changes that may affect your team’s workflows.</p></div><a className="link" href="/demo">View demo ↗</a></div>
    <div className="mode"><strong>{mock ? "Mock workspace" : "Live workspace"}</strong><a href={mock ? "/?mode=live" : "/?mode=mock"}>Switch to {mock ? "live" : "mock"}</a></div>
    <Workspace key={mock ? "mock" : "live"} fixtures={fixtures}/>
  </main>;
}
