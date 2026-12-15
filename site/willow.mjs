// Build once. Each group moves as a single composited layer.
export function willow(seed) {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const paths = []
  for (let i=0; i<10; i++) {
    const x = Math.round(i*112 + random()*90)
    const length = Math.round(220+random()*450)
    const lean = Math.round(110+random()*290)
    paths.push(`<path d="M${x} -45 q${-lean*.35} ${length*.7} ${-lean} ${length}" fill="none" stroke="black" stroke-width="7"/>`)
    for(let j=0; j<10; j++) {
      const t = (j+random())/10
      const a = Math.round(x-lean*t*(.7+.3*t))
      const b = Math.round(-45+length*t*(1.4-.4*t))
      const angle = Math.round((j%2? -12:34)+random()*33)
      const size = (.55+random()*.7).toFixed(2)
      paths.push(`<path transform="translate(${a} ${b}) rotate(${angle}) scale(${size})" d="M0 0 Q-32 60 23 158 Q16 121 21 76 Q23 32 0 0"/>`)
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 800" preserveAspectRatio="none">${paths.join("")}</svg>`
}
