import { z } from "zod";

const base = "https://www.federalregister.gov/api/v1/documents";
const publication = z.object({
  document_number: z.string(),
  title: z.string(),
  abstract: z.string().nullable(),
  publication_date: z.iso.date(),
  type: z.enum(["Rule", "Proposed Rule"]),
  html_url: z.url(),
  agencies: z.array(z.object({ slug: z.string().nullable() })),
});

export function sourceFrom(record) {
  const doc = publication.safeParse(record);
  if (!doc.success) return null;
  const d = doc.data;
  if (!d.abstract?.trim() || !d.agencies.some(a => a.slug === "securities-and-exchange-commission")) return null;
  return { id: d.document_number, title: d.title, text: d.abstract, type: d.type, date: d.publication_date, url: d.html_url };
}

async function read(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
  if (!response.ok) throw new Error("Publication service unavailable");
  return response.json();
}

export async function recentSources() {
  const url = new URL(base + ".json");
  url.searchParams.set("conditions[agencies][]", "securities-and-exchange-commission");
  for (const type of ["RULE", "PRORULE"]) url.searchParams.append("conditions[type][]", type);
  url.searchParams.set("order", "newest");
  url.searchParams.set("per_page", "12");
  const result = await read(url);
  return result.results.map(sourceFrom).filter(Boolean);
}

export async function lookup(id) {
  return sourceFrom(await read(base + "/" + encodeURIComponent(id) + ".json"));
}
