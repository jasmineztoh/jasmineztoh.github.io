// The silhouettes use the original SVG seeds and geometry. Wind uses a separate seed.
function seededRandom(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

function makeBranches(seed, wind) {
  const random = seededRandom(seed)
  const turn = 2 * Math.PI
  return Array.from({ length: 10 }, (_, index) => {
    const x = Math.round(index * 112 + random() * 90)
    const length = Math.round(220 + random() * 450)
    const lean = Math.round(110 + random() * 290)
    return {
      x, length, lean,
      sway: .018 + wind() * .02,
      period: 7 + wind() * 5,
      phase: wind() * turn,
      leaves: Array.from({ length: 10 }, (_, index) => {
        const at = (index + random()) / 10
        return {
          at,
          x: Math.round(x - lean * at * (.7 + .3 * at)) - x,
          y: Math.round(-45 + length * at * (1.4 - .4 * at)) + 45,
          angle: Math.round((index % 2 ? -12 : 34) + random() * 33) * Math.PI / 180,
          size: Number((.55 + random() * .7).toFixed(2)),
          flutter: 1.2 + wind() * 1.8,
          give: .05 + wind() * .13,
          phase: wind() * turn,
        }
      }),
    }
  })
}

const leafOutline = "M0 0 Q-32 60 23 158 Q16 121 21 76 Q23 32 0 0Z"

export function stillWillow(seed) {
  const branches = makeBranches(seed, seededRandom(23)).map(branch => {
    const stem = `<path d="M0 0 Q${-branch.lean * .35} ${branch.length * .7} ${-branch.lean} ${branch.length}" fill="none" stroke="currentColor" stroke-width="7"/>`
    const leaves = branch.leaves.map(leaf => `<use href="#leaf" transform="translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle * 180 / Math.PI}) scale(${leaf.size})"/>`).join("")
    return `<g transform="translate(${branch.x} -45)">${stem}${leaves}</g>`
  }).join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" preserveAspectRatio="none" color="#303631" fill="currentColor"><defs><path id="leaf" d="${leafOutline}"/></defs>${branches}</svg>`
}

if (typeof document !== "undefined") {
  const hero = document.querySelector(".hero")
  if (hero) animateWillow(hero)
}

function animateWillow(hero) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)")
  const blade = new Path2D(leafOutline)
  const wind = seededRandom(23)
  const layers = Array.from(hero.querySelectorAll(".willow-shadow"), (shadow, index) => {
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    const branches = makeBranches(index === 1 ? 61 : 13, wind)
    shadow.append(canvas)
    return { shadow, canvas, ctx, branches }
  }).filter(layer => layer.ctx)

  let visible = false
  let pending = 0
  let last = 0

  function resize() {
    for (const { shadow, canvas } of layers) {
      const { clientWidth, clientHeight } = shadow
      canvas.width = clientWidth ? Math.min(480, clientWidth) : 0
      canvas.height = clientWidth ? Math.round(canvas.width * clientHeight / clientWidth) : 0
    }
    if (!motion.matches) draw(performance.now() / 1000)
  }

  function draw(time) {
    for (const { canvas, ctx, branches, shadow } of layers) {
      const { width, height } = canvas
      if (!width || !height) continue
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, width, height)
      ctx.scale(width / 1000, height / 800)
      // Color, opacity and blur match the approved still. CSS applies opacity to each whole layer.
      ctx.fillStyle = ctx.strokeStyle = "#303631"
      ctx.lineWidth = 7

      for (const { phase, period, sway, x, lean, length, leaves } of branches) {
        const gust = .55 + .45 * Math.sin(time / 9 + phase * .3) *
          Math.sin(time / 4.3 + 1 + phase * .2)
        const swing = (Math.sin(time * Math.PI * 2 / period + phase) * sway +
          Math.sin(time * 1.1 + phase) * sway * .35) * (.6 + gust)

        ctx.save()
        ctx.translate(x, -45)
        ctx.rotate(swing)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(-lean * .35, length * .7, -lean, length)
        ctx.stroke()

        for (const leaf of leaves) {
          const { at, x, y, angle, size, flutter, give, phase } = leaf
          const tremor = (Math.sin(time * flutter + phase) * give +
            Math.sin(time * flutter * 2.3 + phase * 1.7) * give * .3) *
            (.4 + at) * (.5 + gust)
          ctx.save()
          ctx.translate(x, y)
          ctx.rotate(angle + tremor)
          ctx.scale(size, size)
          ctx.fill(blade)
          ctx.restore()
        }
        ctx.restore()
      }
      shadow.classList.add("is-drawn")
    }
  }

  function frame(now) {
    const interval = 1000 / 30
    if (now - last >= interval) {
      last = now - (now - last) % interval
      draw(now / 1000)
    }
    pending = requestAnimationFrame(frame)
  }

  function syncAnimation() {
    if (visible && !document.hidden && !motion.matches) {
      if (!pending) {
        last = performance.now()
        pending = requestAnimationFrame(frame)
      }
    } else {
      cancelAnimationFrame(pending)
      pending = 0
    }
  }

  const observer = new ResizeObserver(resize)
  for (const { shadow } of layers) observer.observe(shadow)
  document.addEventListener("visibilitychange", syncAnimation)
  motion.addEventListener("change", syncAnimation)
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .15
    syncAnimation()
  }, { threshold: .15 }).observe(hero)
}
