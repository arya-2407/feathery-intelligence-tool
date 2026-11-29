import { recentSources } from "../../../lib/sources";
export async function GET() {
  try { return Response.json(await recentSources()); }
  catch { return Response.json({ error: "The Federal Register could not be reached. Your current list is still available." }, { status: 502 }); }
}
