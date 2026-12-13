// Preserve the original linked footnotes and their backlinks at every width.
const article = document.querySelector("#quartz-body main article")
const list = article?.querySelector("[data-footnotes] > ol")
if (list) {
  const refs = [...article.querySelectorAll("a[data-footnote-ref]")]
  const pairs = [...list.children].map(note => ({
    note, ref: refs.find(a => a.hash === "#" + note.id)
  }))
  const wide = matchMedia("(min-width: 1100px)")
  function placeNotes() {
    const enabled = wide.matches && pairs.every(({ref}) => ref?.offsetHeight)
    article.classList.toggle("with-notes",enabled)
    article.style.removeProperty("min-height")
    if (!enabled) return
    const start = article.getBoundingClientRect().top
    let bottom = 0
    for (const {note,ref} of pairs) {
      const top = Math.max(bottom,ref.getBoundingClientRect().top - start - 6)
      note.style.top = top + "px"
      bottom = top + note.offsetHeight + 18
    }
    article.style.minHeight = bottom + "px"
  }
  const observer = new ResizeObserver(placeNotes)
  observer.observe(article.querySelector(".markdown-rendered") || list)
  for (const {note} of pairs) observer.observe(note)
  wide.addEventListener("change",placeNotes)
  document.fonts.ready.then(placeNotes)
  placeNotes()
}
