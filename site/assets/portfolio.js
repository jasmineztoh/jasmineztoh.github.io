const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
const inView = new Set()
const manuallyPaused = new Set()

function play(video) {
  if (!video.hasAttribute("src")) video.src = video.dataset.src
  video.muted = true
  video.play().catch(() => {
    if (video.error) video.closest(".portfolio-media").classList.remove("has-video")
  })
}

const observer = new IntersectionObserver(entries => {
  for (const { target: video, isIntersecting } of entries) {
    if (isIntersecting) {
      inView.add(video)
      if (!reducedMotion.matches && !manuallyPaused.has(video) && !document.hidden) play(video)
    } else {
      inView.delete(video)
      video.pause()
    }
  }
}, { threshold: .25 })

for (const video of document.querySelectorAll(".portfolio-media video")) {
  const frame = video.closest(".portfolio-media")
  const button = frame.querySelector("button")
  function updateButton(playing) {
    const verb = playing ? "暂停" : "播放"
    button.setAttribute("aria-label", verb + button.dataset.title + "演示")
    button.firstElementChild.textContent = playing ? "Ⅱ" : "▶"
  }

  video.addEventListener("playing", () => {
    frame.classList.add("has-video")
    updateButton(true)
  })
  video.addEventListener("pause", () => updateButton(false))
  video.addEventListener("error", () => {
    frame.classList.remove("has-video")
    updateButton(false)
  })
  button.addEventListener("click", () => {
    if (video.paused) {
      manuallyPaused.delete(video)
      play(video)
    } else {
      manuallyPaused.add(video)
      video.pause()
    }
  })
  button.hidden = false
  observer.observe(video)
}

function updateVisibleVideos() {
  for (const video of inView) {
    if (document.hidden || reducedMotion.matches) video.pause()
    else if (!manuallyPaused.has(video)) play(video)
  }
}

document.addEventListener("visibilitychange", updateVisibleVideos)
reducedMotion.addEventListener("change", updateVisibleVideos)
