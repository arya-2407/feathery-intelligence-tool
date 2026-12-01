import { analyze } from "../../../lib/analysis";
import source from "../../../lib/publication.json";
import workflow from "../../../lib/workflow.json";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!/^\d{4}-\d{4,6}$/.test(body?.id ?? "")) return Response.json({ error: "Choose a valid publication." }, { status: 400 });
  if (source.id !== body.id) return Response.json({ error: "Choose one of the selected publications." }, { status: 422 });
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: "To analyze a publication, set OPENAI_API_KEY in .env.local and restart the app." }, { status: 503 });
  try {
    return Response.json(await analyze(source, workflow));
  } catch {
    return Response.json({ error: "Analysis could not be verified. Check the model configuration and try again." }, { status: 502 });
  }
}
