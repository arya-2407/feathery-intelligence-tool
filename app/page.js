import Workspace from "./workspace";
import source from "../lib/publication.json";
import workflow from "../lib/workflow.json";
import { mockAssessment } from "../lib/mock-assessments";

export default async function Home({ searchParams }) {
  const { mode } = await searchParams;
  const mock = mode === "mock" || (mode !== "live" && !process.env.OPENAI_API_KEY);
  return <main>
    <div className="intro">
      <h1>{workflow.name}</h1>
      <p>{workflow.scenario}</p>
      <small>Fictional advisory desk</small>
    </div>
    <Workspace source={source} workflow={workflow} fixture={mock ? mockAssessment(source, workflow) : null}/>
  </main>;
}
