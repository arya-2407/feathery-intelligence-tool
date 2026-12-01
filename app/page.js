import Workspace from "./workspace";
import source from "../lib/publication.json";
import workflow from "../lib/workflow.json";
import { mockAssessment } from "../lib/mock-assessments";

export default async function Home({ searchParams }) {
  const { mode, sample } = await searchParams;
  const mock = mode === "mock" || (mode !== "live" && !process.env.OPENAI_API_KEY);
  return <main>
    <div className="intro"><small>Regulatory intelligence</small><h1>{workflow.name}</h1><p>Compare an SEC publication with a fictional advisory firm’s workflow.</p><a className="link" href="/demo">View demo ↗</a></div>
    <div className="mode"><strong>{mock ? "Mock assessment" : "Live assessment"}</strong><a href={mock ? "/?mode=live" : "/?mode=mock"}>Switch to {mock ? "live" : "mock"}</a></div>
    <Workspace key={String(mock) + String(sample)} source={source} workflow={workflow} fixture={mock ? mockAssessment(source, workflow) : null} showSample={sample === "1" && mock}/>
  </main>;
}
