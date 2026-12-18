const roles = [
  { id: "product", title: "AI 应用产品", focus: "把团队的重复任务拆成可验证的工作流。", skills: ["需求访谈", "交互原型", "工作流设计"] },
  { id: "developer", title: "AI 应用开发", focus: "实现模型调用、工具接入和可交互的原型。", skills: ["交互原型", "工作流设计", "API 接入"] },
  { id: "operations", title: "产品运营", focus: "整理反馈，跟踪新功能的试用效果。", skills: ["需求访谈", "数据分析", "工作流设计"] },
]
const records = [
  { company: "示例团队 A", role: "product", status: "已投递", note: "准备一段能说明业务规则如何落地的演示。" },
  { company: "示例团队 B", role: "developer", status: "待面试", note: "面试前梳理模型调用失败时的处理方式。" },
  { company: "示例团队 C", role: "operations", status: "待投递", note: "先对照岗位描述，确认运营和技术支持的分工。" },
]
const statuses = ["待投递", "已投递", "待面试", "已获 Offer"]
const node = id => document.getElementById(id)
const tags = values => '<div class="tags">' + values.map(label => '<span>' + label + '</span>').join("") + '</div>'

function showMetrics() {
  const count = status => records.filter(item => statuses.indexOf(item.status) >= statuses.indexOf(status)).length
  node("metrics").innerHTML = statuses.slice(1).map(status =>
    '<div class="panel"><small>' + status + '</small><span class="goal">' + count(status) + '</span></div>'
  ).join("")
}

function showRole(role) {
  const matches = records.filter(record => record.role === role.id)
  node("role-detail").innerHTML =
    '<h2>' + role.title + '</h2>' + tags(role.skills) +
    '<h3 class="section-gap">关联岗位</h3>' +
    matches.map(record => '<p>' + record.company + ' · ' + record.status + '</p>').join("")
  for (const button of node("role-cards").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.role === role.id))
  }
}

function showTracking() {
  node("job-list").innerHTML = records.map((record, index) =>
    '<div class="panel record"><div><h3>' + record.company + ' · ' +
    roles.find(role => role.id === record.role).title + '</h3><p class="muted">' + record.note +
    '</p></div><label>进度 <select data-index="' + index + '">' + statuses.map(
      status => '<option' + (record.status === status ? ' selected' : '') + '>' + status + '</option>'
    ).join("") + '</select></label></div>'
  ).join("")
}

function showSkill(skill) {
  const matches = roles.filter(role => role.skills.includes(skill))
  const related = [...new Set(matches.flatMap(role => role.skills))].filter(item => item !== skill)
  node("skill-detail").innerHTML = '<h3>' + skill + '</h3><p>关联岗位</p>' +
    tags(matches.map(role => role.title)) + '<p class="section-gap">常见搭配</p>' + tags(related)
  for (const button of node("skill-buttons").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.skill === skill))
  }
}

node("role-cards").innerHTML = roles.map(role =>
  '<div class="panel"><h2>' + role.title + '</h2><p>' + role.focus +
  '</p><button type="button" data-role="' + role.id + '">查看岗位</button></div>'
).join("")
const skills = [...new Set(roles.flatMap(role => role.skills))]
const positions = [[22, 28], [74, 24], [50, 52], [80, 76], [21, 78]]
const skillMap = node("skill-buttons")
const canvas = skillMap.querySelector("canvas")
const context = canvas.getContext("2d")

function drawSkillLinks() {
  const width = skillMap.clientWidth
  const height = skillMap.clientHeight
  if (!context || !width || !height) return
  const ratio = Math.min(devicePixelRatio || 1, 2)
  canvas.width = width * ratio
  canvas.height = height * ratio
  context.scale(ratio, ratio)
  const coords = ([x, y]) => [width * x / 100, height * y / 100]
  context.strokeStyle = "#789284"
  context.beginPath()
  for (const [index, skill] of skills.entries()) {
    for (let other = index + 1; other < skills.length; other++) {
      if (roles.some(role => role.skills.includes(skill) && role.skills.includes(skills[other]))) {
        context.moveTo(...coords(positions[index]))
        context.lineTo(...coords(positions[other]))
      }
    }
  }
  context.stroke()
}

skills.forEach((skill, index) => {
  const button = document.createElement("button")
  button.type = "button"
  button.dataset.skill = skill
  button.textContent = skill
  button.style.left = positions[index][0] + "%"
  button.style.top = positions[index][1] + "%"
  skillMap.append(button)
})
new ResizeObserver(drawSkillLinks).observe(skillMap)

document.querySelector(".tabs").addEventListener("click", event => {
  const selected = event.target.closest("[data-view]")
  if (!selected) return
  for (const button of document.querySelectorAll("[data-view]")) {
    node(button.dataset.view).hidden = button !== selected
    button.setAttribute("aria-pressed", String(button === selected))
  }
})
node("role-cards").addEventListener("click", event => {
  const selected = event.target.closest("[data-role]")
  if (selected) showRole(roles.find(role => role.id === selected.dataset.role))
})
node("skill-buttons").addEventListener("click", event => {
  const selected = event.target.closest("[data-skill]")
  if (selected) showSkill(selected.dataset.skill)
})
node("job-list").addEventListener("change", event => {
  records[Number(event.target.dataset.index)].status = event.target.value
  showMetrics()
  showRole(roles.find(role => role.id === node("role-cards").querySelector('[aria-pressed="true"]').dataset.role))
})

showRole(roles[0])
showMetrics()
showTracking()
showSkill(skills[0])
