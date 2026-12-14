import { createServer } from "node:http"
import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { extname, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../public", import.meta.url))
const mime = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".webp": "image/webp", ".jpg": "image/jpeg", ".md": "text/markdown; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" }

async function findFile(path) {
  for (const candidate of [path, resolve(path, "index.html"), path + ".html"]) {
    if ((await stat(candidate).catch(() => null))?.isFile()) return candidate
  }
}

const port = Number(process.argv[2] || 4329)
createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname)
    const path = resolve(root, "." + pathname)
    const allowed = path === root || path.startsWith(root + sep)
    const file = allowed ? await findFile(path) : undefined
    if (!file) {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("页面不存在")
      return
    }
    response.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" })
    if (request.method === "HEAD") response.end()
    else createReadStream(file).pipe(response)
  } catch {
    response.writeHead(400).end()
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`))
