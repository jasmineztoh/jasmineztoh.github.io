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
    const opacity = 0.16 + 0.44 * Math.sin(Math.PI * (line + 8) / (count + 12))
    ctx.strokeStyle = `hsla(${hue} / ${opacity})`
    ctx.lineWidth = line % 8 === 0 ? 1.3 : 0.78
    ctx.stroke()
  }
}

const dust = Array.from({ length: 1400 }, (_, i) => {
  const x = (Math.sin(i * 171.43) * 50981.51) % 1
  const y = (Math.sin(i * 48.11) * 8819.83) % 1
  return [Math.abs(x) * width, Math.abs(y) * height, i % 6 === 0 ? 1 : 0.6]
})

function draw(time = 0) {
  ctx.clearRect(0, 0, width, height)
  const ambient = ctx.createRadialGradient(332, 263, 28, 332, 263, 286)
  ambient.addColorStop(0, "rgba(189,145,99,.37)")
  ambient.addColorStop(.45, "rgba(190,181,137,.28)")
  ambient.addColorStop(1, "rgba(208,203,148,0)")
  ctx.fillStyle = ambient
  ctx.fillRect(0, 0, width, height)
  for (const [x, y, size] of dust) {
    const distance = Math.hypot((x - 330) * 1.04, (y - 263) * 1.18)
    const opacity = Math.max(0, 0.19 * (1 - distance / 295))
    ctx.fillStyle = `rgba(65,60,42,${opacity})`
    ctx.fillRect(x, y, size, size)
  }
  hill(358, 258, 216, 65, "63 23% 35%", 0.9, time)
  hill(260, 311, 113, 34, "44 30% 40%", 2.7, -time * 1.2)
  hill(400, 220, 90, 25, "16 58% 48%", 2, time * 1.3)
  const nodes = [[220,303],[337,166],[419,236],[471,323],[304,362]]
  ctx.beginPath()
  ctx.setLineDash([2, 6])
  for (const [index, [x, y]] of nodes.entries()) {
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.strokeStyle = "rgba(129,67,44,.48)"
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.setLineDash([])
  for (const [x, y] of nodes) {
    ctx.beginPath()
    ctx.arc(x, y, 4, 0, 2 * Math.PI)
    ctx.fillStyle = "#a34730"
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
