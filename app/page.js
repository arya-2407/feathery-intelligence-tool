import Workspace from "./workspace";
import source from "../lib/publication.json";
import workflow from "../lib/workflow.json";
import { mockAssessment } from "../lib/mock-assessments";

export default async function Home({ searchParams }) {
  const { mode } = await searchParams;
  const mock = mode === "mock" || (mode !== "live" && !process.env.ANTHROPIC_API_KEY);
  return <main>
    <Workspace source={source} workflow={workflow} fixture={mock ? mockAssessment(source, workflow) : null}/>
  </main>;
}
