import Anthropic from "@anthropic-ai/sdk";
import { analyze } from "../../../lib/analysis";
import source from "../../../lib/publication.json";
import workflow from "../../../lib/workflow.json";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string") return Response.json({ error: "Choose a valid publication." }, { status: 400 });
  if (source.id !== body.id) return Response.json({ error: "Choose one of the selected publications." }, { status: 422 });
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ error: "To run Radar live, set ANTHROPIC_API_KEY in .env.local and restart the app." }, { status: 503 });
  try {
    return Response.json(await analyze(source, workflow));
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return Response.json({ error: "The Anthropic API key was rejected." }, { status: 502 });
    if (err instanceof Anthropic.RateLimitError) return Response.json({ error: "Radar is rate limited. Try again in a minute." }, { status: 503 });
    if (err instanceof Anthropic.APIError) {
      console.error(`Anthropic API error ${err.status}: ${err.message}`);
      return Response.json({ error: "The model request failed. Try again." }, { status: 502 });
    }
    console.error(`Analysis failed: ${err.message}`);
    return Response.json({ error: "Radar's answer could not be verified against the sources. Try again." }, { status: 502 });
  }
}
