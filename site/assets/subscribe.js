const input = document.querySelector("#feed-url")
const button = document.querySelector("#copy-feed-url")
const status = document.querySelector("#feed-copy-status")

button.hidden = false
button.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(input.value)
    status.textContent = "已复制订阅地址。"
  } catch {
    input.focus()
    input.select()
    status.textContent = "地址已选中，请手动复制。"
  }
})
