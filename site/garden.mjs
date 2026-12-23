const gardenGroups = { essays: "长文", notes: "随手记", ideas: "知识主题沉淀" }
const growth = { seedling: "幼苗", budding: "成长中", evergreen: "常青" }
const escape = text => text.replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character])

export function gardenIndex(writing, description) {
  const entries = writing.filter(entry => Object.hasOwn(gardenGroups, entry.group))
  const labels = [...new Set(entries.flatMap(entry => entry.tags))]
    .sort((a, b) => a.localeCompare(b, "zh"))
  const options = values => Object.entries(values)
    .map(([value, label]) => `<option value="${value}">${label}</option>`).join("")

  return `<main class="shell inner-page garden-index">
    <header class="intro">
      <h1>花园</h1>
      <p>${escape(description)}</p>
    </header>
    <section class="garden-directory" aria-labelledby="garden-topics">
      <div class="garden-toolbar">
        <h2 id="garden-topics">主题</h2>
        ${labels.length ? `<nav class="garden-topics" aria-label="文章主题">
          <a href="/garden/" data-topic="" aria-current="true">全部主题</a>
          ${labels.map(label => `<a href="/garden/?topic=${encodeURIComponent(label)}" data-topic="${escape(label)}">${escape(label)}</a>`).join("")}
        </nav>` : '<p class="garden-topic-empty">暂无主题</p>'}
        ${entries.length ? `<div class="garden-filters">
          <select aria-label="成长阶段" id="garden-stage"><option value="">所有成长阶段</option>${options(growth)}</select>
          <select aria-label="文章类型" id="garden-type"><option value="">所有类型</option>${options(gardenGroups)}</select>
        </div>` : ""}
      </div>
      ${entries.length ? `<ul class="garden-entries">
        ${entries.map(entry => `<li data-topics="${escape(JSON.stringify(entry.tags))}" data-stage="${entry.stage}" data-type="${entry.group}">
          <a href="${escape(entry.href)}">
            <h3>${entry.title}</h3>
            ${entry.summary ? `<p>${entry.summary}</p>` : ""}
            <small>${entry.section}${entry.date ? ` · <time datetime="${entry.date}">${entry.date}</time>` : ""}</small>
          </a>
        </li>`).join("")}
      </ul><p id="garden-no-results" role="status" hidden>没有符合当前筛选条件的文章。</p>
      <script type="module" src="/garden-index.js"></script>` : ""}
    </section>
  </main>`
}
