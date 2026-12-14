import { execFileSync } from "node:child_process"
import { readFile } from "node:fs/promises"
import { setTimeout } from "node:timers/promises"
import { published, syncNotes } from "./sync-notes.mjs"

const settings = JSON.parse(await readFile(new URL("../.publish-local.json", import.meta.url), "utf8"))
const preview = process.argv.includes("--local")
const git = (...args) => execFileSync("git", process.platform === "win32" ? ["-c", "http.sslBackend=openssl", ...args] : args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).trim()

if (!preview) {
  if (git("branch", "--show-current") !== "main") throw new Error("发布前请切换到 main 分支。")
  if (git("remote", "get-url", "origin") !== settings.gitRemote) throw new Error("GitHub 发布地址与本机配置不一致。")
  if (git("diff", "--cached", "--name-only", "-z").split("\0").some(path => path && !path.startsWith(published + "/"))) {
    throw new Error("暂存区里有其他改动。请先处理这些改动，再发布文章。")
  }
  git("fetch", "origin", "main")
  const base = git("merge-base", "HEAD", "origin/main")
  if (base !== git("rev-parse", "origin/main")) throw new Error("远端已有更新，请先对齐 main，再发布。")
}

await syncNotes(settings.source)
if (preview) {
  console.log(execFileSync(process.execPath, ["quartz/bootstrap-cli.mjs", "build", "-d", "garden-notes"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }))
  execFileSync(process.execPath, ["site/build.mjs"], { stdio: "inherit" })
  console.log("已更新本机预览。")
} else {
  git("add", "-A", "--", published)
  if (git("diff", "--cached", "--name-only", "--", published)) {
    git("-c", `user.name=${settings.gitName}`, "-c", `user.email=${settings.gitEmail}`,
      "-c", "core.quotePath=false", "commit", "--only", "-m", "更新公开笔记", "--", published)
  }

  const revision = git("rev-parse", "HEAD")
  git("push", "origin", "main")
  console.log(`已同步 GitHub，正在等待网页更新（${revision.slice(0, 7)}）…`)
  const releaseUrl = new URL("release.json", settings.siteUrl)
  releaseUrl.searchParams.set("revision", revision)
  let verified = false
  for (let attempt = 0; attempt < 48; attempt++) {
    const state = await fetch(releaseUrl, { signal: AbortSignal.timeout(8000), headers: { "Cache-Control": "no-cache" } })
      .then(result => result.ok ? result.json() : null).catch(() => null)
    if (state?.revision === revision) {
      console.log(`已上线：${settings.siteUrl}`)
      verified = true
      break
    }
    await setTimeout(5000)
  }
  if (!verified) {
    console.error("GitHub 已收到更新，网页尚未确认更新。Actions 可查看构建状态：")
    console.error(settings.gitRemote.replace(/\.git$/, "") + "/actions")
    process.exitCode = 1
  }
}
