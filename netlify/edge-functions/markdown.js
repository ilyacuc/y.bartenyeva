import { canonicalUrl, markdown } from "../generated/home-markdown.js";

const markdownPath = "/index.md";
const markdownType = "text/markdown";
const alternateLink = `<${new URL(markdownPath, canonicalUrl)}>; rel="alternate"; type="${markdownType}"`;

function prefersMarkdown(accept) {
  const qualities = new Map();
  for (const entry of accept.split(",")) {
    const [range, ...parameters] = entry.toLowerCase().split(";");
    const quality = parameters
      .map((parameter) => parameter.trim())
      .find((parameter) => /^q\s*=/.test(parameter));
    const value = quality === undefined ? 1 : Number(quality.split("=")[1]);
    const type = range.trim();
    if (!qualities.has(type)) {
      qualities.set(type, value >= 0 && value <= 1 ? value : 0);
    }
  }

  const markdownQuality = qualities.get(markdownType) ?? 0;
  const htmlQuality = qualities.get("text/html") ?? qualities.get("text/*") ?? qualities.get("*/*") ?? 0;
  return markdownQuality > 0 && markdownQuality >= htmlQuality;
}

export default async function handleMarkdown(request, context) {
  if (request.method !== "GET" && request.method !== "HEAD") return context.next();

  const directMarkdown = new URL(request.url).pathname === markdownPath;
  if (directMarkdown || prefersMarkdown(request.headers.get("Accept") ?? "")) {
    const headers = new Headers({
      "Content-Type": `${markdownType}; charset=utf-8`,
      Link: `<${canonicalUrl}>; rel="canonical"`,
    });
    if (!directMarkdown) headers.set("Vary", "Accept");

    return new Response(request.method === "HEAD" ? null : markdown, { headers });
  }

  const response = await context.next();
  const result = new Response(response.body, response);
  result.headers.append("Vary", "Accept");
  result.headers.append("Link", alternateLink);
  return result;
}
