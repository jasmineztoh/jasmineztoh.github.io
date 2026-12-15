const canvas = document.querySelector("#field")
const ctx = canvas.getContext("2d")
const { width, height } = canvas
const motion = matchMedia("(prefers-reduced-motion: reduce)")

function hill(centerX, centerY, radius, count, hue, phase, time) {
  for (let line = 0; line < count; line++) {
    const size = radius * (0.16 + (line / count) * 0.84)
    ctx.beginPath()
    for (let step = 0; step <= 240; step++) {
      const angle = step * Math.PI / 120
      const shape = 1 + 0.19 * Math.cos(3 * angle + phase + time)
        + (0.07 + line * 0.001) * Math.sin(5 * angle - phase - time)
        + 0.045 * Math.cos(8 * angle + line * 0.09)
      const dx = Math.cos(angle) * size * shape
      const dy = Math.sin(angle) * size * shape * 0.68
      const x = centerX + dx * 0.86 - dy * 0.49 - line * 0.33
      const y = centerY + dx * 0.5 + dy * 0.86 + line * 0.45
      if (step === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    const main = line === count - 1 || line === count - 5
    const opacity = main ? (line === count - 1 ? .74 : .42) : .12 + .15 * Math.sin(Math.PI * (line + 8) / (count + 12))
    ctx.strokeStyle = `hsla(${hue} / ${opacity})`
    ctx.lineWidth = main ? 2 : .88
    ctx.stroke()
  }
}

function draw(time = 0) {
  ctx.clearRect(0, 0, width, height)
  hill(358, 258, 216, 35, "116 15% 38%", 0.9, time)
  hill(260, 311, 113, 17, "109 14% 46%", 2.7, -time * 1.2)
  hill(400, 220, 90, 14, "127 13% 49%", 2, time * 1.3)
  const nodes = [[220,303],[337,166],[419,236],[471,323],[304,362]]
  ctx.beginPath()
  ctx.setLineDash([2, 6])
  for (const [index, [x, y]] of nodes.entries()) {
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.strokeStyle = "rgba(83,111,88,.46)"
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.setLineDash([])
  for (const [x, y] of nodes) {
    ctx.beginPath()
    ctx.arc(x, y, 4, 0, 2 * Math.PI)
    ctx.fillStyle = "#67836c"
    ctx.fill()
    ctx.strokeStyle = "#f7f5ee"
    ctx.lineWidth = 1.2
    ctx.stroke()
  }
}

let timer
function updateMotion() {
  clearInterval(timer)
  draw()
  if (!motion.matches && !document.hidden && !document.querySelector("#agent-mode:checked")) {
    const start = performance.now()
    timer = setInterval(() => draw((performance.now() - start) / 10000), 100)
  }
}
updateMotion()
motion.addEventListener("change", updateMotion)
document.addEventListener("visibilitychange", updateMotion)

document.querySelector(".reader-switch")?.addEventListener("change", updateMotion)
