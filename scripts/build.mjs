import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { load } from "cheerio";
import TurndownService from "turndown";

const root = new URL("../", import.meta.url);
const dist = new URL("dist/", root);
const edgeOutput = new URL("netlify/generated/", root);
const assets = [
  "Alegreya.ttf",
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

const $ = load(await readFile(new URL("index.html", root), "utf8"));
const canonical = new URL($('head link[rel="canonical"]').attr("href"));
const main = $("main");
const heading = $("header h1").text().trim();
const summary = $('head meta[name="description"]').attr("content");
const booking = $("#scheduling-button");
const contacts = $("#js_contact_modal a[href]");

main.prepend($("<p>").text(summary));
main.prepend($("<h1>").text(heading));

// Render the pricing cards as headings and paragraphs in the text version.
main.find(".highlight-title").each((_, title) => {
  $(title).replaceWith($("<h3>").text($(title).text()));
});
main.find("button").each((_, button) => {
  $(button).replaceWith($("<div>").append($(button).contents()));
});
main.find("span.note").before("<br>");

const contactList = $("<ul>");
contactList.append($("<li>").append(
  $("<a>").attr("href", booking.attr("data-scheduling-url")).text(booking.text().trim()),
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
