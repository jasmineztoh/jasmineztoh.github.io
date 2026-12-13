function closeMenu() {
  document.querySelectorAll(".site-header details[open]").forEach(el => el.open = false)
}
document.addEventListener("click", event => {
  if (!event.target.closest(".site-header summary")) closeMenu()
})
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    document.querySelector(".site-header details[open] summary")?.focus()
    closeMenu()
  }
})
function reveal() {
  const target = document.getElementById(location.hash.slice(1))
  if (target?.matches(".plots details")) target.open = true
}
window.addEventListener("hashchange", reveal)
reveal()
document.addEventListener("click", async event => {
  const button = event.target.closest(".social [data-copy]")
  if (!button) return
  try {
    await navigator.clipboard.writeText(button.dataset.copy)
    button.textContent = "已复制"
  } catch {
    button.textContent = "请手动复制"
  }
  setTimeout(() => button.textContent = "复制", 2000)
})
document.addEventListener("focusin", event => {
  if (!event.target.closest(".site-header details")) closeMenu()
})
