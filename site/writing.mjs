import { readFileSync } from "node:fs"
import { parse } from "yaml"

const root = new URL("../garden-notes/", import.meta.url)
const content = JSON.parse(readFileSync(new URL("../public/static/contentIndex.json", import.meta.url), "utf8"))
const sections = { 长文: "essays", 随手记: "notes", 知识主题沉淀: "ideas", 作品: "work", 图书馆: "books" }
const escape = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")

// Only consider files already emitted by Quartz. Use the generated slug, including its casing.
export const writing = []
for (const {slug, filePath} of Object.values(content)) {
  if (!filePath?.startsWith("garden/published/") || !filePath.endsWith(".md") || filePath.endsWith("/index.md")) continue
  const section = filePath.split("/")[2]
  if (!Object.hasOwn(sections, section)) continue
  const source = readFileSync(new URL(filePath.split("/").map(encodeURIComponent).join("/"), root), "utf8")
  const header = source.replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!header) continue
  const meta = parse(header[1], { maxAliasCount: 0 })
  if (meta.publish !== true) continue
  writing.push({
    key: meta.key, section, group: sections[section], slug, href: "/" + slug.split("/").map(encodeURIComponent).join("/"),
    title: escape(meta.title), summary: escape(meta.description), order: Number(meta.order) || 100,
    tags: (Array.isArray(meta.tags) ? meta.tags : [meta.tags])
      .filter(tag => typeof tag === "string").map(tag => tag.trim()).filter(Boolean),
    stage: ["seedling","budding","evergreen"].includes(meta.stage) ? meta.stage : "seedling",
    date: /^\d{4}-\d\d-\d\d$/.test(meta.date) ? meta.date : "",
  })
}
writing.sort((a,b)=> b.date.localeCompare(a.date) || a.order - b.order || a.slug.localeCompare(b.slug,"zh"))
export const articles = group => writing.filter(item => item.group === group)
