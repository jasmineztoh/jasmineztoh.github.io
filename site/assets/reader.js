const button = document.querySelector("#copy-guide")
const guide = document.querySelector("#guide-text")
const status = button.querySelector("span")
const local = ["localhost","127.0.0.1"].includes(location.hostname)
const body = guide.value.replace(/\]\(\//g, local ? "](/" : `](${location.origin}/`)
guide.value = local ? "以下为本地预览资料，路径仅在站点内有效。无法访问原文时，请说明限制。\n\n"+body : body
let reset
button.addEventListener("click", async () => {
  clearTimeout(reset)
  try {
    await navigator.clipboard.writeText(guide.value)
    status.textContent = "已复制 ✓"
    guide.hidden = true
    reset = setTimeout(() => status.textContent = "复制给 AI", 2200)
  } catch {
    guide.hidden = false
    guide.select()
    status.textContent = "请手动复制"
  }
})
