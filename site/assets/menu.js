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

// Keep the panel open while crossing from its trigger to the card.
for (const panel of document.querySelectorAll(".site-header details")) {
  const trigger = panel.closest(".garden-control") || panel
  let timer
  trigger.addEventListener("pointerenter", e => {
    if (e.pointerType !== "mouse") return
    clearTimeout(timer)
    timer = setTimeout(() => panel.open = true, 110)
  })
  trigger.addEventListener("pointerleave", () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!panel.querySelector(".dropdown :focus-visible")) panel.open = false
    }, 180)
  })
  trigger.addEventListener("pointerdown", () => clearTimeout(timer))
}
