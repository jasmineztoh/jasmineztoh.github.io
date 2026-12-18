import { stillWillow } from "./willow.mjs"
import { writing } from "./writing.mjs"
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { buildFonts } from "./fonts.mjs"
import { feedDiscovery, feedUrl, footer, navigation, pages, readingLabel } from "./pages.mjs"

const output = new URL("../public/", import.meta.url)
const outputPath = path => new URL(path, output)

async function decorateQuartz(directory, prefix = "") {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      await decorateQuartz(path, relative + "/")
    } else if (entry.name.endsWith(".html")) {
      const markup = await readFile(path, "utf8")
      const isNote = markup.includes('data-quartz-plugin="content-page"')
      const back = isNote ? readingLabel(relative) : '<a class="reading-back" href="/">← 首页</a>'
      const decorated = markup
        .replace(/<link rel="icon"[^>]*>/g, "").replace("</head>", '<link rel="icon" type="image/svg+xml" href="/favicon.svg"></head>')
        .replace(/<aside class="left sidebar"[^>]*>/, tag => tag + back)
        .replaceAll('<sup class="footnote-ref">', '&#8288;<sup class="footnote-ref">')
        .replace("</head>", '<link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/fonts/song/index.css"><link rel="stylesheet" href="/studio.css?v=combined-nav-1"><script type="module" src="/sidenotes.js"></script></head>')
        .replace(/<body[^>]*>/, tag => `${tag}${navigation("/garden/")}`)
        .replace("</head>", `${feedDiscovery}</head>`)
        .replace("</body>", `${footer}</body>`)
      if (decorated === markup) throw new Error(`Could not apply the site layout to ${relative}`)
      await writeFile(path, decorated)
    }
  }
}

const { fileURLToPath } = await import("node:url")
await decorateQuartz(fileURLToPath(output))
// Only use tag pages emitted by Quartz for published content.
const tags = (await readdir(outputPath("tags/"), {recursive:true}))
  .filter(file => file.endsWith(".html") && !["index.html","发布测试.html"].includes(file))
  .sort().map(file => {
    const tag = file.slice(0,-5).replaceAll("\\","/")
    const label = tag.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    return `<a href="/tags/${tag.split("/").map(encodeURIComponent).join("/")}">#${label}</a>`
  }).join("")
const intro = await readFile(new URL("./assets/skill.md", import.meta.url), "utf8")
const guideOrder = ["work", "ideas", "essays", "notes", "books"]
const guide = intro + guideOrder.flatMap(group => writing.filter(n => n.group === group)).map(n => "- " + n.section + " · [" + n.title.replaceAll("]","\\]") + "](https://jasmineztoh.github.io" + n.href + ")\n").join("")
pages["index.html"] = pages["index.html"].replace("<!--reader-guide-->", () =>
  guide.replaceAll("&","&amp;").replaceAll("<","&lt;"))
// The homepage embeds only the glyphs used by its heading, intro and navigation.
const heroFonts = await readFile(new URL("./hero-fonts.css", import.meta.url), "utf8")
// Inline the fixed garden labels so their glyphs render together on cold loads.
const gardenHeadingFonts = await readFile(new URL("./garden-heading-fonts.css", import.meta.url), "utf8")
pages["index.html"] = pages["index.html"].replace("</head>", () => "<style>"+heroFonts+"\n"+gardenHeadingFonts+"</style></head>")
for (const [name, html] of Object.entries(pages)) {
  const path = outputPath(name)
  await mkdir(dirname(fileURLToPath(path)), { recursive: true })
  await writeFile(path, html.replace("<!--published-tags-->", () => tags || "暂无公开标签"))
}
await cp(new URL("./assets/", import.meta.url), output, { recursive: true })
await cp(new URL("./willow.mjs", import.meta.url), outputPath("willow.js"))
for (const seed of [13, 61]) {
  await writeFile(outputPath(`willow-still-${seed}.svg`), stillWillow(seed))
}
await writeFile(outputPath("skill.md"), guide)
await buildFonts(output)
const song = new URL("../node_modules/@fontsource-variable/noto-serif-sc/",import.meta.url)
for (const part of ["files","LICENSE"]) {
  await cp(new URL(part,song),outputPath("fonts/song/"+part),{recursive:true})
}
const songCss = await readFile(new URL("index.css",song), "utf8")
await writeFile(outputPath("fonts/song/index.css"), songCss.replaceAll("font-display: swap", "font-display: optional"))
const latinFonts = [
  ["lato", ["lato-latin-400-normal.woff2", "lato-latin-700-normal.woff2"]],
]
for (const [family, files] of latinFonts) {
  const source = new URL("../node_modules/@fontsource/" + family + "/", import.meta.url)
  const folder = "fonts/" + family + "/"
  await mkdir(outputPath(folder), {recursive:true})
  await cp(new URL("LICENSE", source), outputPath(folder + "LICENSE.txt"))
  for (const file of files) await cp(new URL("files/" + file, source), outputPath(folder + file))
}
await writeFile(outputPath("release.json"), JSON.stringify({ revision: process.env.GITHUB_SHA || "local" }) + "\n")

// Keep tag pages and generated folders out of the subscription feed.
const feed = writing.slice(0, 30).map(n => {
  const url = new URL(n.href, feedUrl).href
  const date = Date.parse(n.date)
  return `<item><title>${n.title}</title><link>${url}</link><guid>${url}</guid>
    <description>${n.summary}</description>${Number.isFinite(date) ? "<pubDate>" + new Date(date).toUTCString() + "</pubDate>" : ""}</item>`
})
await writeFile(outputPath("index.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Jasmine · 数字花园</title>
<link>${new URL("/", feedUrl).href}</link><description>最新文章与笔记</description>
<language>zh-CN</language><atom:link href="${feedUrl}" rel="self" type="application/rss+xml"/>
${feed.join("\n")}
</channel></rss>\n`)
