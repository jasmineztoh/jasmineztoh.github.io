const essay = document.getElementById("essay")
const counter = document.getElementById("word-count")
const feedback = document.getElementById("sample-feedback")
const toggle = document.getElementById("show-feedback")

function updateCount() {
  const count = essay.value.trim().split(/\s+/).filter(Boolean).length
  counter.textContent = count + " 词 · Task 2 目标 250 词"
}

essay.addEventListener("input", updateCount)
document.getElementById("sample").addEventListener("click", () => {
  essay.value = [
    "Public libraries are often associated with books, but many now provide services that go beyond lending. In my view, a library should protect its lending service while offering a limited range of activities that respond to local needs.",
    "The strongest argument for focusing on books is that they give people access to knowledge without a subscription. Libraries also offer quiet places for reading and study. In areas where buying books is expensive, this role remains important.",
    "However, community services can help readers make better use of the resources already available. For example, computer classes can help older visitors access digital collections and use public services. These activities can bring people into the library who would otherwise rarely visit.",
    "Overall, books should remain at the centre of the library, and extra services should be chosen according to the needs of its visitors.",
  ].join("\n\n")
  updateCount()
  essay.focus()
})
toggle.addEventListener("click", () => {
  feedback.hidden = !feedback.hidden
  toggle.setAttribute("aria-expanded", String(!feedback.hidden))
  if (!feedback.hidden) feedback.focus()
})
