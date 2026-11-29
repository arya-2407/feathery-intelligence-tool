import { analyze } from "../../../lib/analysis";
import { lookup } from "../../../lib/sources";
import examples from "../../../lib/examples.json";

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!/^\d{4}-\d{4,6}$/.test(body?.id ?? "")) return Response.json({ error: "Choose a valid publication." }, { status: 400 });
  if (!process.env.OPENAI_API_KEY) return Response.json({ error: "To analyze a publication, set OPENAI_API_KEY in .env.local and restart the app." }, { status: 503 });
  try {
    const source = examples.find(s => s.id === body.id) ?? await lookup(body.id);
    if (!source) return Response.json({ error: "This publication is outside the SEC rules feed." }, { status: 422 });
    return Response.json(await analyze(source));
  } catch {
    return Response.json({ error: "Analysis could not be verified. Check the model configuration and try again." }, { status: 502 });
  }
}
