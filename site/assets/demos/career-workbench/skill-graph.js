"use strict";

const skillGraphTopics = [
  ["AI 与应用", /\b(?:ai|llm|rag|agent)\b|人工智能|大模型|提示词|智能体|机器学习|应用工程|模型部署/i],
  ["出海与本地化", /国际化|全球化|出海|跨文化|本地化|海外|locali[sz]ation|globalization|global marketing/i],
  ["增长与营销", /增长|营销|获客|转化|广告|投放|运营|\b(?:growth|marketing|ppc|seo|sem|crm)\b/i],
  ["产品策略与商业化", /产品策略|产品理解|产品增长|产品定位|产品管理|商业化|市场策略|上市策略|价值主张|go.to.market|gtm|product management/i],
  ["品牌与内容", /品牌|内容|文案|传播|公关|创意|brand|copywriting|content/i],
  ["用户与市场研究", /用户研究|用户访谈|用户洞察|市场调研|消费者|需求|调研|竞品|user research|customer insight/i],
  ["客户与解决方案", /客户咨询|客户成功|售前|业务需求|需求诊断|解决方案|方案设计|技术咨询|customer success|solutions? engineer/i],
  ["数据与实验", /数据|分析|指标|实验|归因|可视化|\b(?:sql|analytics|experiments?)\b/i],
  ["设计与体验", /交互|体验|原型|视觉|界面|ui设计|\b(?:ux|ui|figma|usability)\b/i],
  ["工程与交付", /工程|开发|部署|自动化|架构|编程|集成|\b(?:python|javascript|api|devops)\b/i],
  ["协作与沟通", /沟通|协作|协调|团队|汇报|stakeholder|communication|collaboration/i]
];
const skillGraphColors = {
  blue:"#77ade2", green:"#83c6a0", purple:"#ba9ae9",
  orange:"#e9b177", rose:"#e49ab1", teal:"#6fc9c6"
};

function buildSkillGraph(roles, colors) {
  const byName = new Map();
  for (const role of roles) {
    for (const name of role.skills) {
      const key = name.normalize("NFKC").trim().replace(/^#+\s*/, "").toLowerCase();
      if (!key) continue;
      if (!byName.has(key)) byName.set(key, {
        key, name, roles:new Map(), links:new Map(),
        topics:skillGraphTopics.filter(([, pattern]) => pattern.test(key)).map(([topic]) => topic),
        color:Object.hasOwn(skillGraphColors, colors[name]) ? skillGraphColors[colors[name]] : skillGraphColors.blue
      });
      byName.get(key).roles.set(role.id, role);
    }
  }
  const nodes = [...byName.values()];
  const edges = [];
  nodes.forEach((node, index) => {
    node.radius = Math.min(33, 9 * Math.sqrt(node.roles.size));
    for (let next = index + 1; next < nodes.length; next++) {
      const other = nodes[next];
      const common = node.topics.filter(topic => other.topics.includes(topic));
      // A shared specific phrase can connect skills outside the topic dictionary.
      const phrase = common.length ? "" : (node.key.match(/[\p{Script=Han}]{3,}|[a-z0-9]{4,}/gu) || [])
        .find(word => other.key.includes(word) && !/^(能力|专业技能|基础知识|management|planning|skills)$/i.test(word));
      const reason = common.join("、") || phrase;
      if (!reason) continue;
      edges.push({a:node, b:other});
      node.links.set(other, reason);
      other.links.set(node, reason);
    }
  });
  return {nodes, edges};
}

const renderSkillGraph = (() => {
  const section = document.getElementById("skill-graph");
  const view = section.querySelector(".skill-graph-view");
  const layer = section.querySelector(".skill-graph-nodes");
  const canvas = section.querySelector("canvas");
  const context = canvas.getContext("2d");
  const search = section.querySelector("input");
  const detail = section.querySelector("aside");
  const empty = section.querySelector(".skill-graph-empty");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let nodes = [], edges = [], width = 0, height = 0, scale = 1, x = 0, y = 0;
  let selected, hovered, gesture, frame = 0, ticks = 0, signature;

  function paint() {
    context.clearRect(0, 0, width, height);
    const active = hovered || selected;
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const node of nodes) {
      const match = !query || node.key.includes(query) || node.name.toLowerCase().includes(query);
      if (match) matches++;
      node.button.hidden = !match;
      node.visible = match;
      node.button.classList.toggle("is-dim", Boolean(active && node !== active && !active.links.has(node)));
      node.button.classList.toggle("is-active", node === active);
      node.button.setAttribute("aria-pressed", String(node === selected));
      node.button.style.transform = `translate(${node.x * scale + x}px,${node.y * scale + y}px) translate(-50%,-50%)`;
    }
    for (const {a, b} of edges) {
      if (!a.visible || !b.visible) continue;
      context.beginPath();
      context.moveTo(a.x * scale + x, a.y * scale + y);
      context.lineTo(b.x * scale + x, b.y * scale + y);
      context.strokeStyle = active ? (active === a || active === b ? active.color : "#36333d") : "#575261";
      context.stroke();
    }
    const label = query ? `${matches} / ${nodes.length} 项技能` : `${nodes.length} 项技能 · ${edges.length} 条关联`;
    const summary = section.querySelector("output");
    if (summary.value !== label) summary.value = label;
    empty.hidden = matches > 0;
    empty.textContent = nodes.length ? "没有匹配的技能" : "在岗位倾向、原型卡或待面试表添加技能标签后，图谱会自动更新。";
  }

  function step() {
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.vx -= a.x * .0035;
      a.vy -= a.y * .0035;
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const squared = Math.max(20, dx * dx + dy * dy);
        const push = 410 / (squared * Math.sqrt(squared));
        a.vx += dx * push;
        a.vy += dy * push;
        b.vx -= dx * push;
        b.vy -= dy * push;
      }
    }
    for (const {a, b} of edges) {
      const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy) || 1;
      const pull = .011 * (distance - 112 - a.radius - b.radius) / distance;
      a.vx += dx * pull;
      a.vy += dy * pull;
      b.vx -= dx * pull;
      b.vy -= dy * pull;
    }
    for (const node of nodes) {
      node.vx *= .76;
      node.vy *= .76;
      if (gesture?.node === node && gesture.moved) continue;
      node.x += node.vx;
      node.y += node.vy;
    }
  }

  function fit(visible = nodes) {
    if (!visible.length || !width || !height) return;
    const left = Math.min(...visible.map(node => node.x));
    const right = Math.max(...visible.map(node => node.x));
    const top = Math.min(...visible.map(node => node.y));
    const bottom = Math.max(...visible.map(node => node.y));
    scale = Math.max(.08, Math.min(1.55, (width - 135) / Math.max(140, right - left), (height - 105) / Math.max(110, bottom - top)));
    x = width / 2 - (left + right) / 2 * scale;
    y = height / 2 - (top + bottom) / 2 * scale;
  }

  function animate(duration) {
    ticks = Math.max(ticks, duration);
    if (frame) return;
    const run = () => {
      frame = 0;
      if (section.hidden || !ticks) { ticks = 0; return; }
      step();
      ticks--;
      paint();
      if (ticks) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
  }

  function show(node) {
    selected = node;
    detail.replaceChildren();
    detail.hidden = !node;
    if (node) {
      const title = document.createElement("h2");
      title.textContent = node.name;
      const close = document.createElement("button");
      close.type = "button";
      close.className = "skill-graph-close";
      close.setAttribute("aria-label", "关闭技能详情");
      close.textContent = "×";
      close.onclick = () => { show(null); node.button.focus({preventScroll:true}); };
      detail.append(title, close);
      const label = document.createElement("h3");
      label.textContent = `出现于 ${node.roles.size} 个岗位`;
      detail.append(label);
      for (const role of node.roles.values()) {
        const link = document.createElement("a");
        link.href = role.href;
        link.textContent = role.name;
        detail.append(link);
      }
      if (node.links.size) {
        const heading = document.createElement("h3");
        heading.textContent = "相关技能";
        detail.append(heading);
        for (const [neighbor, reason] of node.links) {
          const link = document.createElement("button");
          link.type = "button";
          link.className = "skill-graph-related";
          link.textContent = neighbor.name;
          const why = document.createElement("small");
          why.textContent = reason;
          link.append(why);
          link.onclick = () => {
            search.value = "";
            x = width / 2 - neighbor.x * scale;
            y = height / 2 - neighbor.y * scale;
            show(neighbor);
          };
          detail.append(link);
        }
      }
    }
    paint();
  }

  function zoom(factor, cx = width / 2, cy = height / 2) {
    const next = Math.max(.08, Math.min(4, scale * factor));
    x = cx - (cx - x) * next / scale;
    y = cy - (cy - y) * next / scale;
    scale = next;
    paint();
  }

  new ResizeObserver(([entry]) => {
    const {width:w, height:h} = entry.contentRect;
    if (!w || !h) return;
    width = w;
    height = h;
    const ratio = devicePixelRatio || 1;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    fit();
    paint();
  }).observe(view);
  search.oninput = () => {
    hovered = null;
    show(null);
    fit(nodes.filter(node => node.visible));
    paint();
  };
  section.querySelector(".skill-graph-controls").onclick = event => {
    const action = event.target.closest("[data-graph]")?.dataset.graph;
    if (action === "fit") { fit(nodes.filter(node => node.visible)); paint(); }
    if (action === "in") zoom(1.25);
    if (action === "out") zoom(.8);
  };
  view.addEventListener("wheel", event => {
    if (event.target.closest("aside")) return;
    event.preventDefault();
    const rect = view.getBoundingClientRect();
    zoom(Math.exp(Math.max(-.7, Math.min(.7, -event.deltaY * .002))), event.clientX - rect.left, event.clientY - rect.top);
  }, {passive:false});
  view.addEventListener("pointerdown", event => {
    if (gesture || event.button !== 0 || event.target.closest("aside")) return;
    const button = event.target.closest(".skill-graph-node");
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, node:nodes.find(node => node.button === button), moved:false};
  });
  view.addEventListener("pointermove", event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 5) return;
    if (!gesture.moved) {
      view.setPointerCapture(event.pointerId);
      view.classList.add("is-dragging");
      gesture.moved = true;
    }
    if (gesture.node) {
      gesture.node.x += dx / scale;
      gesture.node.y += dy / scale;
      if (!reducedMotion.matches) animate(24);
    } else {
      x += dx;
      y += dy;
    }
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    paint();
  });
  function finishGesture(event) {
    if (gesture?.id !== event.pointerId) return;
    if (event.type === "pointerup" && !gesture.moved && !gesture.node && !event.target.closest("aside")) show(null);
    gesture = null;
    view.classList.remove("is-dragging");
  }
  view.addEventListener("pointerup", finishGesture);
  view.addEventListener("pointercancel", finishGesture);
  view.addEventListener("pointerleave", event => {
    if (!gesture?.moved) finishGesture(event);
  });
  view.addEventListener("keydown", event => {
    if (event.key === "Escape") { show(null); return; }
    if (event.target !== view) return;
    const directions = {ArrowLeft:[30,0],ArrowRight:[-30,0],ArrowUp:[0,30],ArrowDown:[0,-30]};
    if (directions[event.key]) {
      event.preventDefault();
      const [dx,dy] = directions[event.key];
      x += dx; y += dy; paint();
    }
    if (event.key === "+" || event.key === "=") zoom(1.25);
    if (event.key === "-") zoom(.8);
  });

  return (roles, colors) => {
    const next = JSON.stringify([roles, colors]);
    if (next === signature) return;
    signature = next;
    const previous = new Map(nodes.map(node => [node.key, node]));
    const selectedKey = selected?.key;
    ({nodes, edges} = buildSkillGraph(roles, colors));
    hovered = undefined;
    layer.replaceChildren();
    nodes.forEach((node, index) => {
      const angle = index * 2.399963;
      const orbit = 40 * Math.sqrt(index);
      const prior = previous.get(node.key);
      Object.assign(node, {x:prior?.x ?? Math.cos(angle) * orbit, y:prior?.y ?? Math.sin(angle) * orbit, vx:0, vy:0});
      const button = node.button = document.createElement("button");
      button.type = "button";
      button.className = "skill-graph-node";
      button.style.setProperty("--node-color", node.color);
      button.style.setProperty("--node-diameter", `${node.radius * 2}px`);
      button.setAttribute("aria-label", `${node.name} · ${node.roles.size} 个岗位`);
      const label = document.createElement("span");
      label.textContent = node.name;
      button.append(label);
      button.onclick = () => show(node === selected ? null : node);
      button.onpointerenter = () => { if (!gesture) { hovered = node; paint(); } };
      button.onpointerleave = () => { hovered = null; paint(); };
      button.onfocus = () => { hovered = node; paint(); };
      button.onblur = () => { hovered = null; paint(); };
      layer.append(button);
    });
    const passes = nodes.length > 220 ? 12 : 65;
    for (let i = 0; i < passes; i++) step();
    fit();
    show(nodes.find(node => node.key === selectedKey));
    if (!reducedMotion.matches) animate(nodes.length > 220 ? 12 : 45);
  };
})();
