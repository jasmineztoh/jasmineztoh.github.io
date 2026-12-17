import { createServer } from "node:http"
import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import { extname, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("../public", import.meta.url))
const mime = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".webp": "image/webp", ".mp4": "video/mp4", ".jpg": "image/jpeg", ".md": "text/markdown; charset=utf-8", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" }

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
    const type = mime[extname(file)] || "application/octet-stream"
    const { size } = await stat(file)
    const headers = { "Content-Type": type, "Content-Length": size }

    if (type === "video/mp4") {
      headers["Accept-Ranges"] = "bytes"
      const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
      if (range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
        const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
        if (start > end) {
          response.writeHead(416, { "Content-Range": `bytes */${size}` }).end()
          return
        }
        response.writeHead(206, {
          ...headers,
          "Content-Length": end - start + 1,
          "Content-Range": `bytes ${start}-${end}/${size}`,
        })
        if (request.method === "HEAD") response.end()
        else createReadStream(file, { start, end }).pipe(response)
        return
      }
    }

    response.writeHead(200, headers)
    if (request.method === "HEAD") response.end()
    else createReadStream(file).pipe(response)
  } catch {
    response.writeHead(400).end()
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/`))
