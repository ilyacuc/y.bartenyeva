import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { load } from "cheerio";
import TurndownService from "turndown";

const root = new URL("../", import.meta.url);
const dist = new URL("dist/", root);
const edgeOutput = new URL("netlify/generated/", root);
const assets = [
  "Alegreya.ttf",
  "Alegreya.woff2",
  "apple-touch-icon.png",
  "css/",
  "favicon-16x16.png",
  "favicon-32x32.png",
  "favicon.ico",
  "icon.png",
  "img/",
  "index.html",
  "js/",
  "llms.txt",
  "robots.txt",
  "site.webmanifest",
  "sitemap.xml",
];

const homepage = new URL("index.html", root);
const html = await readFile(homepage, "utf8");
const $ = load(html);
const canonical = new URL($('head link[rel="canonical"]').attr("href"));
const main = $("main");
const heading = $("header h1").text().trim();
const summary = $('head meta[name="description"]').attr("content");
const booking = $("#scheduling-button");
const contacts = $("#contacts a[href]");

const structuredData = JSON.parse($('script[type="application/ld+json"]').text());
for (const offer of structuredData.hasOfferCatalog.itemListElement) {
  const section = new URL(offer.url, canonical).hash;
  const price = $(section).find(".session-price").text().trim();
  if (!/^\d+$/.test(price)) throw new Error(`Missing session price for ${section}`);
  offer.price = price;
}
const json = JSON.stringify(structuredData, null, 2).replaceAll("<", "\\u003c");
const htmlWithPrices = html.replace(
  /(<script type="application\/ld\+json">)[\s\S]*?(<\/script>)/,
  (_, open, close) => `${open}\n      ${json.replaceAll("\n", "\n      ")}\n    ${close}`,
);
if (htmlWithPrices !== html) await writeFile(homepage, htmlWithPrices);

main.prepend($("<p>").text(summary));
main.prepend($("<h1>").text(heading));

// Render the pricing cards as headings and paragraphs in the text version.
main.find(".highlight-title").each((_, title) => {
  $(title).replaceWith($("<h3>").text($(title).text()));
});
main.find(".js_booking_link, .js_contact_link").each((_, link) => {
  $(link).replaceWith($("<div>").append($(link).contents()));
});
main.find("span.note").before("<br>");

const contactList = $("<ul>");
contactList.append($("<li>").append(
  $("<a>").attr("href", booking.attr("href")).text(booking.text().trim()),
));
contacts.each((_, contact) => {
  const link = $(contact);
  contactList.append($("<li>").append(
    $("<a>").attr("href", link.attr("href")).text(link.find("img").attr("alt")),
  ));
});
main.append($("<h2>").text("Запись и контакты"), contactList);

main.find("a[href]").each((_, link) => {
  $(link).attr("href", new URL($(link).attr("href"), canonical).href);
});

const turndown = new TurndownService({ headingStyle: "atx", bulletListMarker: "-", br: "\\" });
const markdown = `${turndown.turndown(main.html()).replaceAll("\u00a0", " ")}\n`;
const edgeModule = [
  `export const canonicalUrl = ${JSON.stringify(canonical.href)};`,
  `export const markdown = ${JSON.stringify(markdown)};`,
  "",
].join("\n");

await rm(dist, { recursive: true, force: true });
await Promise.all([mkdir(dist), mkdir(edgeOutput, { recursive: true })]);
await Promise.all([
  ...assets.map((asset) => cp(new URL(asset, root), new URL(asset, dist), { recursive: true })),
  writeFile(new URL("index.md", root), markdown),
  writeFile(new URL("index.md", dist), markdown),
  writeFile(new URL("home-markdown.js", edgeOutput), edgeModule),
]);
