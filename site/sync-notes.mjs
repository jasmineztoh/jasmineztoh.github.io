import { access, copyFile, mkdir, readFile, readdir, realpath, unlink, writeFile } from "node:fs/promises"
import { basename, dirname, extname, relative, resolve, sep } from "node:path"
import { parseDocument } from "yaml"
import { unified } from "unified"
import remarkParse from "remark-parse"

export const published = "garden-notes/garden/published"
const assetExtensions = new Set([".avif", ".gif", ".jpg", ".jpeg", ".png", ".webp", ".pdf", ".mp3", ".mp4", ".wav", ".webm"])

async function listFiles(root, current = root, skipPrivate = true) {
  const files = []
  for (const entry of await readdir(current, { withFileTypes: true })) {
    if (entry.isSymbolicLink() || (skipPrivate && /^[._]/.test(entry.name))) continue
    const path = resolve(current, entry.name)
    if (await realpath(path) !== path) continue
    if (entry.isDirectory()) files.push(...await listFiles(root, path, skipPrivate))
    if (entry.isFile()) files.push(relative(root, path).split(sep).join("/"))
  }
  return files
}

function metadata(text, name) {
  const source = text.replace(/^\uFEFF/, "")
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) return {}
  const doc = parseDocument(match[1])
  if (doc.errors.length) throw new Error(`文章属性格式有误：${name}`)
  return { data: doc.toJS({ maxAliasCount: 0 }), body: source.slice(match[0].length) }
}

function attachmentTargets(body) {
  const tree = unified().use(remarkParse).parse(body)
  const links = []
  const references = new Set()
  const definitions = new Map()

  function scan(node) {
    if (node.type === "link" || node.type === "image") links.push(node.url)
    if (node.type === "linkReference" || node.type === "imageReference") references.add(node.identifier)
    if (node.type === "definition") definitions.set(node.identifier, node.url)
    if (node.type === "text") {
      for (const match of node.value.matchAll(/!?\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g)) links.push(match[1].trim())
    }
    node.children?.forEach(scan)
  }
  scan(tree)
  for (const id of references) if (definitions.has(id)) links.push(definitions.get(id))
  return links
}

function resolveAttachment(target, note, allAssets) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) return undefined
  const path = decodeURIComponent(target.split(/[?#]/)[0]).replaceAll("\\", "/")
  if (!assetExtensions.has(extname(path).toLowerCase())) return undefined
  if (path.startsWith("/") || path.split("/").includes("..")) {
    throw new Error(`公开附件必须放在「公开发布」目录内：${note} → ${path}`)
  }

  const besideNote = dirname(note) === "." ? path : `${dirname(note)}/${path}`
  if (allAssets.has(besideNote)) return besideNote
  if (allAssets.has(path)) return path
  const matches = [...allAssets].filter(file => basename(file) === path)
  if (matches.length === 1) return matches[0]
  throw new Error(`找不到唯一的公开附件：${note} → ${path}`)
}

export async function syncNotes(source) {
  const root = resolve(source)
  if (await realpath(root) !== root) throw new Error("公开发布目录需要使用真实文件夹。")
  const files = (await listFiles(root)).sort()
  const assets = new Set(files.filter(file => assetExtensions.has(extname(file).toLowerCase())))
  const selected = new Set()
  let noteCount = 0
  for (const file of files.filter(name => extname(name).toLowerCase() === ".md")) {
    if (file === "写作板.md") continue
    const { data, body } = metadata(await readFile(resolve(root, file), "utf8"), file)
    if (data?.publish !== true) continue
    if (file.toLowerCase() === "index.md") throw new Error("请给文章起一个专有文件名，index.md 留给目录页。")
    selected.add(file)
    noteCount++
    for (const target of attachmentTargets(body)) {
      const attachment = resolveAttachment(target, file, assets)
      if (attachment) selected.add(attachment)
    }
  }

  const output = resolve(published)
  await mkdir(output, { recursive: true })
  if (await realpath(output) !== output) throw new Error("无法同步到重定向后的项目目录。")
  const existing = await listFiles(output, output, false)
  const index = "index.md"
  for (const file of selected) {
    const destination = resolve(output, file)
    await mkdir(dirname(destination), { recursive: true })
    if (await realpath(dirname(destination)) !== dirname(destination)) throw new Error(`目标文件夹已重定向：${file}`)
    if ((await access(destination).then(() => true, () => false)) && await realpath(destination) !== destination) {
      throw new Error(`目标文件已重定向：${file}`)
    }
    await copyFile(resolve(root, file), destination)
  }
  for (const file of existing) {
    if (file !== index && !selected.has(file)) await unlink(resolve(output, file))
  }
  const indexPath = resolve(output, index)
  if (existing.includes(index) && await realpath(indexPath) !== indexPath) throw new Error("目录页路径已重定向。")
  await writeFile(indexPath, "---\ntitle: 文章归档\npublish: true\n---\n\n按主题浏览我的写作与作品。\n")
  console.log(`已同步 ${noteCount} 篇公开文章、${selected.size - noteCount} 个引用的附件。`)
}
