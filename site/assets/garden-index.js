const stage = document.querySelector("#garden-stage")
const type = document.querySelector("#garden-type")
const links = [...document.querySelectorAll(".garden-topics a")]
const entries = [...document.querySelectorAll(".garden-entries li")].map(card => ({
  card, topics: JSON.parse(card.dataset.topics), stage: card.dataset.stage, type: card.dataset.type,
}))
const empty = document.querySelector("#garden-no-results")

function filter() {
  const requested = new URLSearchParams(location.search).get("topic") || ""
  const topic = links.some(link => link.dataset.topic === requested) ? requested : ""
  for (const link of links) {
    if (link.dataset.topic === topic) link.setAttribute("aria-current", "true")
    else link.removeAttribute("aria-current")
  }
  let count = 0
  for (const entry of entries) {
    const matches = (!topic || entry.topics.includes(topic))
      && (!stage.value || stage.value === entry.stage)
      && (!type.value || type.value === entry.type)
    entry.card.hidden = !matches
    if (matches) count++
  }
  empty.hidden = count > 0
}

for (const select of [stage, type]) select.addEventListener("change", filter)
filter()
