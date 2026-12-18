const projects = [
  {
    id: "amazon-ads-hot",
    title: "Amazon Ads Hot",
    category: "行业资讯",
    href: "https://amazon-marketing-digest.jasmineztoh.chatgpt.site/",
    tools: ["AIHOT", "DeepSeek API", "MCP"],
    paragraphs: [
      '这是个亚马逊广告资讯网站，既能追踪平台功能变化，也能收集各地专家的教程，还能教你怎么把AI用到实际亚马逊广告投放工作中。设计初衷是想让它能每天帮我找些优秀行业案例或者热点讯息让我学习一下，做着做着发现这个讯息可以覆盖的更广',
      '这是我在上一份工作中设计的最喜欢的一个网站，还为它设计了LOGO-AAH，在github上也至少推送了70个版本',
      '因为从行业者的身份来说，我知道它解决了很多痛点，提供了很多有价值的讯息。我很想把它推广出去，打算为它写一篇公众号，不过目前这版还值得再优化一下',
      '感谢卡兹克AIHOT的开源！',
    ],
  },
  {
    id: "lodestone",
    href: "https://github.com/jasmineztoh/lodestone",
    title: "磁石 Lodestone",
    category: "写作工具",
    tools: ["React", "React Flow", "DeepSeek API"],
    paragraphs: [
      '这款工具设计的初衷是探索<strong>语言模型能不能引导我们思考得更多，写得更严谨</strong>。AI会围绕”我到底在说什么？我手里有哪些证据支撑这个主张？主张和证据是怎么连起来的？“这三个问题辅助我来写作',
      '夺回思考的主动权！有了AI后，写作变得又难又简单，给人灵感，但又激发惰性，所以把它赶到人们思考圈的边界上才是最安全的',
      '但是这个边界在哪里，我也不知道，所以目前还在原型设计中。感谢Appleton的开源（PS: Appleton 是我的职业榜样,I love her,这个网站里面的数字花园就来源于她的理念）',
    ],
  },
  {
    id: "keyword-research",
    href: "https://github.com/jasmineztoh/amazon-keyword-research-v2",
    title: "关键词调研 skill",
    category: "广告工作流",
    tools: ["Agent Skills", "Python", "openpyxl"],
    paragraphs: [
      '这是一个广告投词筛选skill。为什么做？整理十几份竞品流量词，再从中选出和自己产品相关的热点词，细心点做至少要两个小时，因为得从找竞品开始。而我要管理二十几款产品，得做到天荒地老才能做完，而流量词每周都在变化，需要一直更新',
      '想想就欲哭无泪。所以花点时间，请教前辈把他们所有的筛词经验写成agent能执行的判断规则，这个过程很有意思，感觉我一直在向agent妥协让步，前后磨合了非常多的版本，不过好在终于不用我亲自筛词了。',
    ],
  },
  {
    id: "ielts",
    href: "/demos/ielts/",
    title: "雅思备考本",
    category: "学习工具",
    tools: ["DeepSeek API", "JSON Schema", "Markdown"],
    paragraphs: [
      '备考雅思时，我想要一个简单方便的电子备考笔记本，但是又不能只有笔记本的功能，还要帮我下载听力材料，出口语练习题，批改作文，还要能跨设备同步，随时跟踪我的学习进度，安排我的日计划...（yaoqiuzhenduo)',
      '市面上没有这样的工具吗？有。但是它要收我money。。还很难满足我的个性化需求。。。所以还不如自己手搓一个，想加什么功能我随时都能加上，方便自己，为难token。',
    ],
  },
  {
    id: "career-workbench",
    href: "/demos/career-workbench/",
    media: "career-workbench-demo",
    title: "求职工作台",
    category: "求职工具",
    tools: ["Node.js", "SQLite", "MCP"],
    paragraphs: [
      '这个工具用来帮我在求职中over掉所有信息整理的工作，从”挖掘我的原型岗位卡→搜集匹配公司→一对一改简历→跟踪投递→对比筛选“都能干，我负责想：我想干什么？我要去哪个团队？现在的能力支持我去这个团队吗？',
      '对了，它还有个亮点: 技能图谱。会提取所有我想去岗位的技能标签制成关系图谱，直观看到自己未来还需要补足哪些技能；',
      '感谢Amruth开源的reactive-resume,让我不用再因为简历而操心，功能太强大了！',
    ],
  },
]

export function portfolio() {
  return `<main class="shell portfolio">
    <h1>项目</h1>
    ${projects.map(({ id, title, category, href, media = id, tools, paragraphs }, index) => {
      const video = `/works/${media}.mp4`
      return `<article class="portfolio-project" id="${id}" aria-labelledby="${id}-title">
        <p class="portfolio-category">${category}</p>
        <h2 id="${id}-title">${title}</h2>
        <div class="portfolio-tools">
          <p>使用的技术</p>
          <ul>${tools.map(tool => `<li>${tool}</li>`).join("")}</ul>
        </div>
        <div class="portfolio-copy">
          ${paragraphs.map(paragraph => `<p>${paragraph}</p>`).join("")}
          ${href ? `<a class="portfolio-link" href="${href}">点击查看 <span aria-hidden="true">↗</span></a>` : ""}
        </div>
        <figure class="portfolio-media">
          <img src="/works/${media}.webp" width="960" height="540" alt="" ${index === 0 ? "" : 'loading="lazy"'} decoding="async">
          <video data-src="${video}" width="1920" height="1080" muted loop playsinline preload="none" aria-label="${title}演示"></video>
          <button type="button" class="portfolio-play" aria-label="播放${title}演示" data-title="${title}" hidden><span aria-hidden="true">▶</span></button>
        </figure>
      </article>`
    }).join("")}
  </main>`
}
