export function willow(seed, animated = false) {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const branches = []
  for (let i = 0; i < 10; i++) {
    const x = Math.round(i * 112 + random() * 90)
    const length = Math.round(220 + random() * 450)
    const lean = Math.round(110 + random() * 290)
    const stem = `<path d="M${x} -45 q${-lean * .35} ${length * .7} ${-lean} ${length}" fill="none" stroke="#282d2a" stroke-width="2.4" stroke-linecap="round"/>`
    const leaves = []
    const tips = []
    for (let j = 0; j < 10; j++) {
      const t = (j + random()) / 10
      const a = Math.round(x - lean * t * (.7 + .3 * t))
      const b = Math.round(-45 + length * t * (1.4 - .4 * t))
      const angle = Math.round((j % 2 ? -12 : 34) + random() * 33)
      const size = ((.55 + random() * .7) * (1.04 - .43 * t * t)).toFixed(2)
      if (j >= 7 && (i + j) % 3 === 0) continue
      const leaf = `<path transform="translate(${a} ${b}) rotate(${angle}) scale(${size})" d="M0 0 C-17 40 -11 103 26 158 C6 105 21 43 0 0 Z"/>`
      if (j < 5) leaves.push(leaf)
      else tips.push(leaf)
    }
    if (animated) {
      const phase = (13 + (x + length) % 101) / 10
      const duration = 8.6 + (lean % 49) / 10
      const tipX = Math.round(x - lean * .4)
      const tipY = Math.round(length * .55 - 45)
      branches.push(`<g class="willow-branch" style="--pivot:${x}px -45px;--period:${duration.toFixed(1)}s;--phase:-${phase.toFixed(1)}s">${stem}${leaves.join("")}<g class="willow-tips" style="--pivot:${tipX}px ${tipY}px;--tip-period:${(9 + (length % 46) / 10).toFixed(1)}s">${tips.join("")}</g></g>`)
    } else {
      branches.push(stem, ...leaves, ...tips)
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" preserveAspectRatio="none" fill="#282d2a">${branches.join("")}</svg>`
}
