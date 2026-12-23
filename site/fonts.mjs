import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { basename } from "node:path"

const dependencies = new URL("../node_modules/", import.meta.url)
const footerCharacters = Array.from(new Set("想了解最新动态吗？"), char => char.codePointAt(0))
const selections = [
  {
    css: "@free-fonts/lxgw-wenkai/lxgw-wenkai.css",
    license: "@free-fonts/lxgw-wenkai/LICENSE",
    folder: "wenkai",
    weights: [400],
  },
  {
    css: "@ibm/plex-sans-sc/css/ibm-plex-sans-sc-default.css",
    license: "@ibm/plex-sans-sc/LICENSE.txt",
    folder: "plex",
    weights: [400, 600],
  },
]

export async function buildFonts(output) {
  const styles = []
  const fontRoot = new URL("fonts/", output)
  for (const { css, license, folder, weights } of selections) {
    const sheet = new URL(css, dependencies)
    const destination = new URL(folder + "/", fontRoot)
    const faces = (await readFile(sheet, "utf8")).matchAll(/@font-face\s*\{([^}]+)\}/g)
    const assets = new Map()

    await mkdir(destination, { recursive: true })
    await copyFile(new URL(license, dependencies), new URL("LICENSE.txt", destination))
    for (const [, face] of faces) {
      const weight = Number(face.match(/font-weight:\s*(\d+)/)?.[1])
      const font = face.match(/url\(["']?([^"'()]+\.woff2)["']?\)/)?.[1]
      const range = face.match(/unicode-range:\s*([^;]+);/)?.[1]
      if (!weights.includes(weight) || !font || !range) continue

      if (folder === "wenkai") {
        const [first, last = first] = range.slice(2).split("-").map(code => parseInt(code, 16))
        const covered = footerCharacters.filter(code => code >= first && code <= last)
        if (covered.length) {
          const name = basename(font)
          assets.set(name, new URL(font, sheet))
          const footerRange = covered.map(code => "U+" + code.toString(16)).join(",")
          styles.push(`@font-face{font-family:"Footer WenKai";font-weight:400;font-style:normal;font-display:block;src:url("./wenkai/${name}") format("woff2");unicode-range:${footerRange}}`)
        }
        continue
      }

      const name = basename(font)
      const family = face.match(/font-family:\s*([^;]+);/)?.[1]
      if (!family) throw new Error(`Missing font family in ${css}`)
      assets.set(name, new URL(font, sheet))
      styles.push(`@font-face{font-family:${family};font-style:normal;font-weight:${weight};font-display:swap;src:url("./${folder}/${name}") format("woff2");unicode-range:${range}}`)
    }
    if (assets.size === 0) throw new Error(`No webfont subsets found in ${css}`)
    await Promise.all(Array.from(assets, ([name, asset]) => copyFile(asset, new URL(name, destination))))
  }
  await writeFile(new URL("fonts.css", fontRoot), styles.join("\n") + "\n")
}
