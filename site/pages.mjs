const sections = [
  ["首页", "/"], ["作品", "/work/"], ["花园", "/garden/"], ["关于", "/about/"],
]

export function navigation(active) {
  return `<header class="site-header"><div class="shell header-inner">
    <a class="wordmark" href="/" aria-label="Jasmine 首页"><span class="flower" aria-hidden="true">✳</span> Jasmine<span class="period">.</span></a>
    <nav aria-label="主导航">${sections.map(([label, url]) => `<a href="${url}"${active === url ? ' aria-current="page"' : ''}>${label}</a>`).join("")}</nav>
  </div></header>`
}

export const footer = `<footer class="site-footer"><div class="shell footer-inner">
  <div class="footer-intro">
    <a href="/" class="wordmark"><span class="flower" aria-hidden="true">✳</span> Jasmine<span class="period">.</span></a>
    <p>记录广告、数据与做工具的过程。</p>
    <a class="footer-feed" href="/index.xml" type="application/rss+xml">RSS 订阅 <span aria-hidden="true">↗</span></a>
  </div>
  <nav aria-label="页脚导航">
    <div><h2>浏览</h2><a href="/work/">作品</a><a href="/garden/">数字花园</a></div>
    <div><h2>更多</h2><a href="/garden/published/">公开笔记</a><a href="/about/">关于 Jasmine</a></div>
  </nav>
  <small>© ${new Date().getFullYear()} Jasmine</small>
</div></footer>`

const projects = [
  { slug: "data-notes", type: "数据与研究", title: "广告报表，如何变成决策", summary: "从指标口径和数据粒度出发，梳理从报表到判断的过程。", art: "report" },
  { slug: "research-desk", type: "产品与工具", title: "把零散的研究放回一个工作台", summary: "用更清晰的界面组织进展、下一步和回顾。", art: "desk" },
]

const notes = [
  { slug: "reading-reports", type: "广告分析", title: "读广告报表前，先核对什么？" },
  { slug: "research-to-action", type: "研究工作流", title: "怎样把研究整理成可执行的下一步？" },
  { slug: "tending-notes", type: "数字花园", title: "什么样的笔记值得公开？" },
]

function art(kind) {
  return kind === "report"
    ? `<div class="project-art report" aria-hidden="true"><div class="mock report-sheet"><div class="mock-top"><i></i><i></i><i></i></div><div class="mock-body"><div class="mock-text"><i></i><i></i><i></i></div><div class="mock-chart">${[26,48,35,67,55,79,62,92,76].map(v=>`<b style="--bar:${v}%"></b>`).join("")}</div><div class="mock-legend"><i></i><i></i></div></div></div></div>`
    : `<div class="project-art desk" aria-hidden="true"><div class="mock desk-sheet"><div class="mock-top"><i></i><i></i><i></i></div><div class="desk-body"><div class="desk-sidebar"><i></i><i></i><i></i><i></i></div><div class="desk-board">${Array.from({length:3},(_,i)=>`<div><span></span><b class="card-${i}"><i></i><i></i></b><b><i></i><i></i></b></div>`).join("")}</div></div></div></div>`
}

function projectGrid() {
  return `<div class="project-grid">${projects.map(p => `<a class="project" href="/work/${p.slug}/">
    ${art(p.art)}<div class="project-info"><p class="metadata">${p.type} <span>·</span> 示例案例</p>
    <h3>${p.title}<span aria-hidden="true">↗</span></h3><p>${p.summary}</p></div></a>`).join("")}</div>`
}

function notesList(items = notes) {
  return `<ul class="note-list">${items.map(n => `<li><a href="/garden/${n.slug}"><span class="note-topic">${n.type}</span><span>${n.title}</span><span aria-hidden="true">↗</span></a></li>`).join("")}</ul>`
}

function document(title, active, body, description) {
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title === "首页" ? "Jasmine · 作品与笔记" : title+" · Jasmine"}</title>
<meta name="description" content="${description}"><link rel="alternate" type="application/rss+xml" title="Jasmine · 花园笔记" href="/index.xml"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/studio.css"></head>
<body class="studio">${navigation(active)}${body}${footer}</body></html>`
}

export const pages = {
  "index.html": document("首页", "/", `<main class="shell">
    <section class="hero"><div class="hero-copy">
      <h1>我的作品<span class="hero-title-line">与笔记<span>。</span></span></h1>
      <p class="hero-description">这里放做过的项目，也记录还在思考的问题。关于广告、数据，以及怎样把想法做成工具。</p>
      <div class="actions"><a class="primary" href="/work/">浏览作品 <span aria-hidden="true">↗</span></a><a class="text-link" href="/garden/">进入数字花园 <span aria-hidden="true">↗</span></a></div>
    </div><div class="hero-art" aria-hidden="true"><canvas id="field" width="640" height="530"></canvas></div></section>
    <section class="homepage-section" aria-labelledby="work-title"><div class="section-heading"><h2 id="work-title">精选作品</h2><a href="/work/">全部作品 <span aria-hidden="true">↗</span></a></div>${projectGrid()}</section>
    <section class="homepage-section" aria-labelledby="notes-title"><div class="section-heading"><h2 id="notes-title">花园笔记</h2><a href="/garden/">进入花园 <span aria-hidden="true">↗</span></a></div>${notesList()}<p><a class="text-link" href="/garden/published/">查看 Obsidian 发布的文章 <span aria-hidden="true">↗</span></a></p></section>
    <script type="module" src="/field.js"></script>
  </main>`, "Jasmine 的个人作品与数字花园"),
  "work/index.html": document("作品", "/work/", `<main class="shell inner-page"><section class="intro"><h1>作品<span>。</span></h1><p>从一个问题出发，记录做判断、做设计和做工具的过程。</p></section>${projectGrid()}</main>`, "案例目录与作品介绍"),
  "about/index.html": document("关于", "/about/", `<main class="shell inner-page"><section class="intro about"><h1>你好，我是 Jasmine<span>。</span></h1><p>我把项目、研究和写作放在这里。作品页记录一个问题是怎么被处理的，花园则收录仍在补充的方法与想法。</p><div class="actions"><a href="/work/" class="primary">浏览作品 <span aria-hidden="true">↗</span></a><a href="/garden/" class="text-link">进入数字花园 <span aria-hidden="true">↗</span></a></div></section></main>`, "关于 Jasmine 的个人站"),
}

const caseSections = [
  [
    ["背景", "一份广告复盘可能同时涉及活动、目标和搜索词等多个粒度。先把报表各自能回答的问题摆清楚，才能给下一步的判断找依据。"],
    ["过程", "列出每份报表的时间窗口、归因口径和行粒度。按一致的口径比较活动表现，再回到搜索词或投放目标的具体明细。"],
    ["交付示例", "一页口径对照表和一份待核实问题清单。当前页面演示作品结构，图中为界面示意。"],
  ],
  [
    ["背景", "研究过程里，素材、判断和待办经常混在同一张清单里。重新打开时，很难快速知道该往哪里继续。"],
    ["过程", "从复查、跟进和复盘三个动作出发，梳理每个动作所需的信息，再把信息放回对应的视图。"],
    ["交付示例", "一张可浏览的工作台布局，以及卡片的状态和下一步入口。图中为界面示意。"],
  ],
]
for (const [index, p] of projects.entries()) {
  pages[`work/${p.slug}/index.html`] = document(p.title, "/work/", `<main class="shell case-page">
    <a href="/work/" class="back-link">← 全部作品</a>
    <header class="intro"><p class="metadata">${p.type} · 示例案例</p><h1>${p.title}<span>。</span></h1><p>${p.summary}</p></header>
    ${art(p.art)}
    <div class="case-copy">${caseSections[index].map(([title, copy]) => `<section><h2>${title}</h2><p>${copy}</p></section>`).join("")}<section><h2>关联笔记</h2>${notesList([notes[index]])}</section></div>
  </main>`, p.summary)
}
