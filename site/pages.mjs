import { writing, articles } from "./writing.mjs"
import { bookGrid, featuredBooks } from "./library.mjs"
const gardenLinks = [
  ["长文","essays","围绕感兴趣主题撰写的带有强烈个人观点的文章",
    '<path fill="currentColor" stroke="none" d="M12 1Q6 8 12 14Q18 8 12 1M1 10Q3 18 11 19Q10 11 1 10M23 10Q21 18 13 19Q14 11 23 10M0 23Q6 16 12 22Q18 16 24 23Z"/>'],
  ["随手记","notes","一些我还未完全理解的事情的零散笔记，包括部分日记",
    '<path fill="currentColor" stroke="none" d="M0 6Q3 16 12 17Q10 7 0 6M24 6Q21 16 12 17Q14 7 24 6"/>'],
  ["知识沉淀","ideas","我从阅读、日常观察和实践得到的知识总结",
    '<circle cx="12" cy="12" r="10"/><path d="M12 2Q13 10 22 12Q13 14 12 22Q10 13 2 12Q11 10 12 2Z"/>'],
  ["灵感收集","inspiration","看到的有趣链接、文章、研究资料和一闪而过的念头",
    '<path d="M20 11 11 20C5 26-2 18 4 12L14 2C18-2 24 4 20 8L10 18C8 20 5 17 7 15L16 6"/>'],
  ["已读书架","read","我读过的，影响深刻的和想推荐的书",
    '<path d="M2 4Q7 2 12 6Q17 2 22 4V20Q17 18 12 22Q7 18 2 20ZM12 6V22"/>'],
  ["想读书单","wishlist","还未读过，但非常吸引我的书",
    '<path stroke-dasharray="3 4" d="M12 1 22 6.5V17.5L12 23 2 17.5V6.5ZM2 6.5 12 12 22 6.5M12 12V23"/>'],
]
const homeLinks = [
  gardenLinks[0], gardenLinks[1],
  ["知识主题沉淀","ideas","源于我的观察与研究"],
  ["图书馆","books","我读过的和我想读的书"]
]
function menuItem(name,href,description,icon) {
  const tag = href ? "a" : "div"
  return `<${tag} class="menu-item" ${href ? `href="${href}"` : 'aria-disabled="true"'}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>
    <span><strong>${name}</strong><span>${description}</span></span>
  </${tag}>`
}
const gardenMenu = gardenLinks.map(([name,id,description,icon])=>menuItem(name,`/${id}/`,description,icon)).join("")
const aboutMenu = [
  menuItem("了解我","/about/","我在做什么，最近在想什么",'<circle cx="12" cy="7" r="4"/><path d="M3 21a9 8 0 0 1 18 0"/>'),
  menuItem("联系我","#contact","邮箱和社交账号",'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>')
].join("")
const readerSwitch = `<div class="reader-switch" role="group" aria-label="阅读模式">
        <input type="radio" id="human-mode" name="reader" checked aria-controls="human-view">
        <label for="human-mode"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0Z"/></svg>Human</label>
        <input type="radio" id="agent-mode" name="reader" aria-controls="agent-view">
        <label for="agent-mode"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="12" rx="5"/><path d="M9 14v2m6-2v2M12 9Q11 3 6 3Q6 7 12 7Q13 2 19 2Q18 7 12 7"/></svg>Agent</label>
      </div>`

export function navigation(active) {
  return `<header class="site-header"><div class="shell header-inner">
    <a href="/" aria-label="Jasmine 首页"><img class="garden-mark" src="/z.svg" alt=""></a>
    <nav aria-label="主导航">
      <div class="garden-control"><a href="/garden/">数字花园</a><details name="sections"><summary aria-label="数字花园菜单"></summary><div class="dropdown garden-menu">${gardenMenu}</div></details></div>
      <a href="/work/" ${active==="/work/"?'aria-current="page"':""}>作品展示</a>
      <details name="sections"><summary>关于</summary><div class="dropdown about-menu">${aboutMenu}</div></details>
    ${active === "/" ? readerSwitch : ""}</nav></div></header><script type="module" src="/menu.js"></script>`
}

// Monochrome marks from Simple Icons 11 (CC0)
const social = [
  ["Github","GitHub","https://github.com/jasmineztoh"],["Linkedin","LinkedIn"],["Tencentqq","QQ 邮箱","mailto:1798457623@qq.com"],
  ["Gmail","Gmail","mailto:zhangyanhua574@gmail.com"],["Xiaohongshu","小红书",null,"452306810"],["Wechat","微信",null,"13635746647"]
].map(([icon,label,url,account])=>{
  const mark = `<img width="23" height="23" src="/${icon}.svg" alt="">`
  if (account) return `<button type="button" aria-label="${label}" title="${label}" popovertarget="id-${icon}">${mark}</button>
    <div class="account" id="id-${icon}" popover><div>${label}号</div><strong>${account}</strong>
    <button type="button" data-copy="${account}">复制</button></div>`
  return url ? `<a href="${url}" aria-label="${label}" title="${label}">${mark}</a>` :
    `<span role="img" aria-label="${label}暂未开放" title="${label}暂未开放">${mark}</span>`
}).join("")
export const footer = `<footer class="site-footer" id="contact"><div class="shell footer-inner">
  <div class="footer-intro">
    <p>想了解最新动态吗？</p>
    <a class="footer-feed" href="/index.xml" type="application/rss+xml"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="3" cy="13" r=".8"/><path d="M2 7a7 7 0 0 1 7 7M2 2a12 12 0 0 1 12 12"/></svg>通过 RSS 订阅</a>
    <div class="social">${social}</div>
    <small>© ${new Date().getFullYear()} Jasmine</small>
  </div>
  <nav aria-label="页脚导航"><div><a href="/">首页</a><a href="/garden/">数字花园</a><a href="/work/">作品展示</a><a href="/about/">了解我</a></div>
    <div><a href="/essays/">长文</a><a href="/notes/">随手记</a><a href="/ideas/">知识主题沉淀</a><a href="/books/">图书馆</a></div></nav>
</div></footer>`

const projects = articles("work")

const stages = {
  seedling: ["幼苗","初步想法",2],
  budding: ["成长中","已有脉络，仍在补充",3],
  evergreen: ["常青","观点成熟，持续修订",5]
}
function leaves(stage) {
  const [name,meaning,count] = stages[stage]
  const paths = ["M11 17Q2 16 0 6Q10 7 11 17","M13 17Q22 16 24 6Q14 7 13 17","M12 13Q5 6 12 0Q19 6 12 13","M12 20Q4 15 0 23Q7 24 12 20","M12 20Q20 15 24 23Q17 24 12 20"]
  return `<svg viewBox="0 0 24 24" role="img" aria-label="${name}" width="20" height="20" fill="currentColor"><title>${name} · ${meaning}</title><path d="${paths.slice(0,count).join(' ')}"/></svg>`
}
export function readingLabel(path) {
  const entry = writing.find(n=>path === n.slug + ".html")
  if (!entry) return '<a class="reading-back" href="/garden/">← 数字花园</a>'
  const {group,stage,section} = entry
  const progress = ["ideas","notes","essays"].includes(group) ? leaves(stage)+stages[stage][0] : ""
  return `<div class="reading-label"><a href="/${group}/">← ${section}</a>${progress}</div>`
}

function art(kind) {
  return kind === "report"
    ? `<div class="project-art report" aria-hidden="true"><div class="mock report-sheet"><div class="mock-top"><i></i><i></i><i></i></div><div class="mock-body"><div class="mock-text"><i></i><i></i><i></i></div><div class="mock-chart">${[26,48,35,67,55,79,62,92,76].map(v=>`<b style="--bar:${v}%"></b>`).join("")}</div><div class="mock-legend"><i></i><i></i></div></div></div></div>`
    : `<div class="project-art desk" aria-hidden="true"><div class="mock desk-sheet"><div class="mock-top"><i></i><i></i><i></i></div><div class="desk-body"><div class="desk-sidebar"><i></i><i></i><i></i><i></i></div><div class="desk-board">${Array.from({length:3},(_,i)=>`<div><span></span><b class="card-${i}"><i></i><i></i></b><b><i></i><i></i></b></div>`).join("")}</div></div></div></div>`
}

function projectGrid() {
  return `<div class="project-grid">${projects.map(p => `<a class="project" href="${p.href}">
    ${art(p.key === "ads" ? "report" : "desk")}<div class="project-info"><p class="metadata">${p.key==="ads" ? "行业资讯 · 开源二次开发" : "学习工具 · 个人项目"}</p>
    <h3>${p.title}<span aria-hidden="true">↗</span></h3><p>${p.summary}</p></div></a>`).join("")}</div>`
}

function document(title, active, body, description) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<title>${title === "首页" ? "Jasmine zhang.com" : title+" · Jasmine"}</title>
<meta name="description" content="${description}"><link rel="alternate" type="text/markdown" href="/skill.md" title="Jasmine Zhang · Agent 阅读指南"><link rel="alternate" type="application/rss+xml" title="Jasmine · 花园笔记" href="/index.xml"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/studio.css?v=willow-motion-1"></head>
<body class="studio">${navigation(active)}${body}${footer}</body></html>`
}

const booksIntro = articles("books").map(n=>`<a class="shelf-note" href="${n.href}">${n.title} →</a>`).join("")
const collections = {
  essays: `<div class="essays">${articles("essays").map(n=>`
    <a href="${n.href}">
      <img src="/${n.key==="tools" ? "reading-reports" : "research-to-action"}.svg" alt="" width="320" height="310">
      <h4>${n.title}</h4>
      <p>${n.summary}</p>
      <small>${n.date ? `<time datetime="${n.date}">${n.date.replaceAll("-"," / ")}</time>` : ""}${leaves(n.stage)}</small>
    </a>`).join("")}</div>`,
  notes: `<div class="key" role="group" aria-label="叶片代表的成熟度">${Object.entries(stages).map(([id,[name,text]])=>`<span>${leaves(id)}<b>${name}</b>${text}</span>`).join("")}</div>
    ${articles("notes").map(n=>`<a class="sprout" href="${n.href}">${leaves(n.stage)}${n.title}</a>`).join("")}`,
  ideas: articles("ideas").map(n=>`<a class="topic" href="${n.href}">
    <svg class="topic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="10"/>
      <path class="topic-petal" d="M12 2Q13 10 22 12"/>
      <path class="topic-petal" d="M22 12Q13 14 12 22"/>
      <path class="topic-petal" d="M12 22Q10 13 2 12"/>
      <path class="topic-petal" d="M2 12Q11 10 12 2"/>
    </svg>
    <div><h4>${n.title}</h4><p>${n.summary}</p><small>${leaves(n.stage)} ${stages[n.stage][0]} · ${stages[n.stage][1]}</small></div>
  </a>`).join(""),
  books: bookGrid(),
  inspiration: '<div class="idea-tags"><!--published-tags--></div>',
  read: bookGrid(),
  wishlist: '<h3>想再读的书</h3>' + bookGrid(["parachute"]),
}
const topicBlocks = homeLinks.map(([name,id,description])=>`
  <section id="${id}">
    <h3><a href="/${id}/">${name} <span aria-hidden="true">→</span></a></h3>
    <p class="plot-description">${description}</p>${id === "books" ? featuredBooks : collections[id]}
  </section>`).join("")

export const pages = {
  "index.html": document("首页", "/", `<main class="shell">
    <section class="hero">
      <div class="light" aria-hidden="true"><i class="willow-shadow"></i><i class="willow-shadow"></i><i class="willow-shadow"></i></div>
      <div class="hero-copy">
      <div id="human-view">
      <h1>学习，创造，设计，进化</h1>
      <div class="hero-description"><p lang="en"><span>An AI builder &amp; curious generalist</span><span>Here I share my prototypes, design notes and half-baked ideas.</span><span>Building thoughtful little tools for myself and others as I learned.</span></p></div>
      <div class="actions"><a class="primary" href="/work/">浏览作品 <span aria-hidden="true">↗</span></a><a class="text-link" href="/garden/">进入数字花园 <span aria-hidden="true">↗</span></a></div>
      </div>
      <div id="agent-view">
        <h1>你好，Agent。</h1>
        <div class="hero-description"><p>我做过亚马逊广告，也用 AI 做工具。<br>想知道我们适不适合一起工作？<br>带一个你们正在解决的问题来吧。</p></div>
        <div class="actions">
          <button class="primary" id="copy-guide" type="button"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="7" y="6" width="10" height="12" rx="2"/><path d="M4 14H3V2H13V3"/></svg><span aria-live="polite">复制给 AI</span></button>
          <a class="text-link" href="/skill.md" download>下载 skill.md ↓</a>
        </div>
        <textarea hidden readonly aria-label="手动复制阅读指南" id="guide-text"><!--reader-guide--></textarea>
      </div>
      <script src="/reader.js" type="module"></script>
    </div><div class="hero-art" aria-hidden="true"><canvas id="field" width="640" height="530"></canvas></div></section>
    <section class="garden-home" id="garden">
      <h2><a href="/garden/" aria-label="The Garden">The <img class="floral-g" src="/garden-g.svg" alt="G">arden</a></h2><p class="garden-lead">数字花园是一个由不完美的笔记、文章和想法组成的集合，随着时间的推移慢慢生长。 <a href="/garden/">了解更多 →</a></p>
      <div class="plots">${topicBlocks}</div>
    </section>
    <script type="module" src="/willow.js?v=motion-1"></script>
    <script type="module" src="/field.js?v=restore-hero-1"></script>
  </main>`, "Jasmine 的个人作品与数字花园"),
  "work/index.html": document("作品", "/work/", `<main class="shell inner-page"><section class="intro"><h1>作品<span>。</span></h1><p>从每天读广告资讯，到写完一篇英语作文。我和 AI 一起做了两个自己用的工具。</p></section>${projectGrid()}</main>`, "案例目录与作品介绍"),
  "about/index.html": document("关于", "/about/", `<main class="shell inner-page"><section class="intro about"><h1>你好，我是 Jasmine<span>。</span></h1><p>做亚马逊广告时，我给自己搭了一个资讯站。备考雅思时，我又做了一个练习本。我喜欢观察人做一件事时在哪一步停下来，再试试能不能把那一步改得顺手一点。</p><p>最近我在想，如果找工作的人和招人的团队都用上 AI，我们会更容易遇见彼此吗？</p><div class="actions"><a href="/work/" class="primary">浏览作品 <span aria-hidden="true">↗</span></a><a href="/garden/" class="text-link">进入数字花园 <span aria-hidden="true">↗</span></a></div></section></main>`, "关于 Jasmine 的个人站"),
}

// Keep older portfolio URLs useful after the sample pages have left the index.
for (const [path, key, fallback] of [
  ["work/data-notes/index.html","ads","work"],
  ["work/research-desk/index.html","ielts","work"],
  ["garden/reading-reports.html","tools","essays"],
  ["garden/research-to-action.html","coffee","essays"],
  ["garden/tending-notes.html","output","notes"],
]) {
  const target = writing.find(n=>n.key===key)?.href || `/${fallback}/`
  pages[path] = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Jasmine</title><meta http-equiv="refresh" content="0;url=${target}"><a href="${target}">继续阅读 →</a></html>`
}

for (const [name,id,description] of [...gardenLinks, homeLinks.find(([,key])=>key==="books")]) {
  const anchor = homeLinks.some(([,key])=>key===id) ? id : id==="inspiration" ? "garden" : "books"
  pages[`${id}/index.html`] = document(name,"/garden/",`<main class="shell collection">
    <a class="back-link" href="/#${anchor}">← The Garden</a>
    <h1>${name}</h1><p>${description}</p>
    ${["read","wishlist"].includes(id) ? `<p><a href="/books/">查看全部图书 →</a></p>` : ""}<div class="plots"><section id="${id}">${id==="books" ? booksIntro : ""}${collections[id]}</section></div>
  </main>`,description)
}
