"use strict";

const paths = {
  settings:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="white"/><circle cx="15" cy="12" r="2" fill="white"/><circle cx="10" cy="18" r="2" fill="white"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="m15 4 5 5M4 20l5-.8L20 8a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  prev:'<path d="m14 6-6 6 6 6"/>',
  next:'<path d="m10 6 6 6-6 6"/>',
  up:'<path d="m6 15 6-6 6 6"/>'
};
const stages = {research:"信息搜集区",tracking:"跟踪复盘区",offers:"匹配选择区",skills:"技能图谱",landscape:"深圳科技企业"};
const statuses = {watch:"待投递",applied:"已投递",silent:"无回复",rejected:"已被拒",interview:"已面试",replied:"已回复",second:"待二面",offer:"已 Offer",awaitingReply:"待回复",scheduled:"待面试",awaitingOffer:"待 Offer",review:"待复盘",pending:"Pending"};
const zones = {stretch:"拉伸区",comfort:"正常区"};

const trackingGroups = {
  applications:{name:"待投递",states:["watch"]},
  interviews:{name:"待面试",states:["scheduled","second"]},
  reviews:{name:"待复盘",states:["interview","review"]}
};
const progressStages = [
  {name:"待投递",states:["watch"]},
  {name:"待回复",states:["applied","silent","replied","awaitingReply"]},
  {name:"待面试",states:["scheduled","second"]},
  {name:"待 Offer",states:["interview","review","awaitingOffer"]},
  {name:"已拒绝",states:["rejected"]},
  {name:"已 Offer",states:["offer"]}
];
const statusColors = {
  watch:["#edf0f4","#536474"],applied:["#e1edfb","#345f8b"],silent:["#ececf0","#636577"],
  rejected:["#fbe2e4","#9c3d49"],interview:["#e9e1fa","#6a4f96"],replied:["#def2ed","#366f61"],
  second:["#fcebcf","#906528"],offer:["#d8efe3","#2f7252"],awaitingReply:["#e4eaf9","#536c9e"],
  scheduled:["#dceff5","#326d81"],awaitingOffer:["#e6e7fa","#61569a"],review:["#f4e3f2","#8c547f"],
  pending:["#e1e5e9","#5b6570"]
};
const zoneColors = {stretch:["#e3d9ef","#654783"],comfort:["#e1edf4","#426c84"]};
const matches = {ability:"能力度",strength:"擅长度",interest:"兴趣度"};
const matchColors = {ability:"#306baf",strength:"#0e8065",interest:"#b46731"};
const palette = {
  teal:["松绿","#326c5c"],
  blue:["雾蓝","#406986"],
  orange:["赭棕","#8f6139"],
  purple:["鸢尾紫","#755e91"],
  rose:["莓红","#93596a"],
  indigo:["靛蓝","#545c8d"]
};
const milestones = {
  application:{name:"投递",goal:20,states:["applied","interview","offer","rejected","silent","replied","second","awaitingReply","scheduled","awaitingOffer","review"]},
  interview:{name:"面试",goal:8,states:["interview","offer","second","awaitingOffer","review"]},
  offer:{name:"Offer",goal:3,states:["offer"]}
};
const rules = {
  manual:"手动填写",
  companies:"公司岗位总数",
  application:"累计达到投递",
  interview:"累计达到面试",
  offer:"累计获得 Offer",
  ...Object.fromEntries(Object.entries(statuses).map(([id,label])=>["status-"+id,"当前状态 · "+label]))
};
const key = "career-workbench-public-v1";
const $ = id => document.getElementById(id);
const editor = $("editor");
const dialog = $("dialog");
const cards = $("cards");
let selectedRoleId = "";
let selectedOfferId = "";
let selectedTrackingGroup = "";
let calendarCompanyId = "";
let calendarMonth = "";
const expandedStages = new Set(["research"]);
const expandedCompanies = new Set();
let submitEditor;
let noticeTimer;
const sharedMode=false;
let sharedRevision=-1;
let sharedReady=false;
let sharedInitialized=false;
const builtInExamples = [
  {companyId:"example-interview-company",companyName:"星舟科技（示例）",roleId:"example-interview-role",roleName:"示例岗位"},
  {companyId:"example-offer-company",companyName:"云栖科技（Offer 示例）",roleId:"example-offer-role",roleName:"Offer 示例"}
];

function withoutBuiltInExamples(saved) {
  const companies=saved.companies.filter(company=>!builtInExamples.some(example=>
    company.id===example.companyId&&company.name===example.companyName
  ));
  const roles=saved.roles.filter(role=>!builtInExamples.some(example=>
    role.id===example.roleId&&role.name===example.roleName&&!companies.some(company=>company.roleId===role.id)
  ));
  return {...saved,companies,roles,interviewExampleAdded:true,offerExampleAdded:true};
}

function prepareState(saved){
  const next=withoutBuiltInExamples(saved||{roles:[],companies:[],kpis:[null,null,null]});
  if(!next.layoutV3){
    while(next.roles.length<4) next.roles.push(emptyRole(next.roles));
    next.layoutV3=true;
  }
  return next;
}

function sharedRequest(method,body,route="/api/state"){
  const request=new XMLHttpRequest();
  request.open(method,route,false);
  if(body){
    request.setRequestHeader("Content-Type","application/json");
    request.setRequestHeader("X-Workbench-Client","browser");
  }
  request.send(body?JSON.stringify(body):null);
  const result=JSON.parse(request.responseText);
  if(request.status!==200) throw new Error(result.error||"本地数据库不可用。");
  return result;
}

function acceptShared(snapshot){
  if(!Number.isSafeInteger(snapshot.revision)) throw new Error("本地数据库响应无效。");
  sharedReady=true;
  sharedRevision=snapshot.revision;
  sharedInitialized=snapshot.state!==null;
}

function loadState(){
  if(sharedMode){
    try {
      const snapshot=sharedRequest("GET");
      acceptShared(snapshot);
      return prepareState(snapshot.state);
    } catch {
      notify("未连接到本地数据库。请重新启动工作台服务。");
      return prepareState(null);
    }
  }
  return prepareState(readState());
}
let state=loadState();

function readState() {
  let saved;
  let legacy;
  try {
    saved=JSON.parse(localStorage.getItem(key));
    legacy=JSON.parse(null);
  } catch { /* Allow a fresh workspace if storage is unavailable. */ }
  if(saved?.roles && saved?.companies && saved?.kpis) return saved;

  // Keep any edited sample rows and leave the original v1 save intact.
  const sampleHashes = [4141242825,1899541604,104725051,795050197,3837071953,2717436663];
  const companies=(legacy?.companies||[]).filter(company=>{
    const index=Number(company.id.split("-").at(-1));
    if(!company.demo || !sampleHashes[index]) return true;
    let hash=2166136261;
    for(const character of JSON.stringify(company)) hash=Math.imul(hash^character.charCodeAt(0),16777619);
    return (hash>>>0)!==sampleHashes[index];
  });
  const roles=(legacy?.roles||[]).filter(role=>!role.demo||companies.some(company=>company.roleId===role.id));
  const kpis=Object.entries(milestones).map(([rule,{name,goal}])=>{
    const prior=legacy?.goals?.[rule];
    return prior&&prior!==goal ? {name,rule,goal:prior,value:0} : null;
  });
  while(roles.length<3) roles.push(emptyRole(roles));
  return {roles,companies,kpis};
}

function emptyRole(roles) {
  const colors=Object.keys(palette);
  const color=colors.find(color=>!roles.some(role=>role.color===color))||colors[roles.length%colors.length];
  return {id:crypto.randomUUID(),name:"",jd:[],color};
}
function reached(status) {
  return Object.fromEntries(Object.entries(milestones).filter(([,item])=>item.states.includes(status)).map(([key])=>[key,true]));
}
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name]}</svg>`;
}
for(const node of document.querySelectorAll("[data-icon]")) node.innerHTML=icon(node.dataset.icon);

function esc(value) {
  return String(value??"").replace(/[&<>"']/g,s=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[s]);
}
function safeUrl(value) {
  try {
    const url=new URL(value);
    return ["http:","https:"].includes(url.protocol)?url.href:"";
  } catch { return ""; }
}
function notify(message) {
  $("notice").textContent=message;
  if(dialog.open && $("editor-status")) $("editor-status").textContent=message;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$("notice").textContent="",2400);
}
function commit(next,message="已保存",rerender=true) {
  try {
    if(sharedMode){
      if(!sharedReady) throw new Error("本地数据库未连接，无法保存。");
      acceptShared(sharedRequest("PUT",{state:next,revision:sharedRevision}));
    }else localStorage.setItem(key,JSON.stringify(next));
  } catch(error) {
    notify(sharedMode?error.message:"保存失败，请检查浏览器存储空间。");
    return false;
  }
  state=next;
  if(rerender) render();
  notify(message);
  return true;
}
function patchCompany(id,patch,message,rerender=true) {
  const previous=state.companies.find(company=>company.id===id);
  if(!previous){notify("这条公司记录已更新，请刷新后重试。");return false;}
  if(patch.roleId&&patch.roleId!==previous.roleId&&previous.prototypeSlot!==undefined){
    patch={...patch,prototypeSlot:""};
  }
  if(patch.status){
    patch={...patch,milestones:{...previous.milestones,...reached(patch.status)}};
    if(patch.status==="pending"&&previous.status!=="pending") patch.pausedStatus=previous.status;
  }
  return commit({...state,companies:state.companies.map(c=>c.id===id?{...c,...patch}:c)},message,rerender);
}
function page() {
  const hash=location.hash.slice(1).split("/")[0];
  return Object.hasOwn(stages,hash)?hash:"research";
}
function included(company,stage) {
  if(stage==="tracking") return ["watch","applied","interview","silent","replied","second","awaitingReply","scheduled","awaitingOffer","review","pending","rejected","offer"].includes(company.status);
  if(stage==="offers") return company.status==="offer";
  return true;
}
function money(amount) {
  return new Intl.NumberFormat("zh-CN",{maximumFractionDigits:2}).format(amount);
}
function act(action,label,glyph,attrs="",style="button") {
  return `<button type="button" class="${style}" data-action="${action}" ${attrs}>${glyph?icon(glyph):""}${label}</button>`;
}
function attr(name,value) { return `data-${name}="${esc(value)}"`; }
function options(source,value) {
  return Object.entries(source).map(([id,label])=>`<option value="${esc(id)}"${id===value?" selected":""}>${esc(label)}</option>`).join("");
}
function metricValue(metric) {
  if(metric.rule==="manual") return metric.value;
  if(metric.rule==="companies") return state.companies.length;
  if(metric.rule.startsWith("status-")) return state.companies.filter(c=>c.status===metric.rule.slice(7)).length;
  return state.companies.filter(c=>c.milestones?.[metric.rule]).length;
}
const metricCharacters = [
  '<path d="M15 22l3-19 15 2-3 19M10 22l27 4"/><path d="M18 31q5-5 8 0 4-4 7-1" stroke-width="2.5"/><circle cx="20" cy="26" r=".8" fill="currentColor"/><circle cx="28" cy="27" r=".8" fill="currentColor"/>',
  '<path d="M13 28Q8 8 23 8q8-5 14 4M14 24l-4 17 7 2 3-7M17 20q5-7 10-3t10-1"/>',
  '<path d="M15 22l22 1q-2-8-8-11-8 2-14 10Z" fill="#a6b7ca"/><path d="M9 22l28 1M28 12l-1-5m0 0q-7 0-9-5 7 0 9 5 7-5 11-3-3 5-11 3"/>'
];
const metricInk = ["#df8b19", "#2878b7", "#369657"];
function sketchCharacter(index,className="") {
  return `<svg class="${className}" viewBox="0 0 48 67" aria-hidden="true"><path d="M15 22q-3 12 9 14 12 0 12-12M25 36l-2 16m-10-9 11 5 14-9M23 52l-9 12m9-12 9 13"/>${metricCharacters[index]}</svg>`;
}
function metricCards() {
  return state.kpis.map((metric,index)=>{
    const value=metric?metricValue(metric):0;
    const progress=metric?Math.max(0,Math.min(1,value/metric.goal)):0;
    const track=`<div class="ink-track" ${metric?`role="progressbar" aria-label="${esc(metric.name)}" aria-valuemin="0" aria-valuemax="${metric.goal}" aria-valuenow="${progress*metric.goal}" aria-valuetext="${value} / ${metric.goal}"`:'aria-hidden="true"'} style="--position:${progress*100}%"><div class="ink-course"><svg class="ink-line" viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true"><path d="M1 11Q102 12 239 9M2 13Q116 13 235 10"/><path d="M218 2l21 7-20 8"/><path class="ink-energy" pathLength="100" d="M1 11Q102 12 239 9" stroke-dasharray="${progress*100} 101"/></svg><span class="ink-start"></span>${sketchCharacter(index,"ink-runner")}</div></div>`;
    const label=metric?`<div class="metric-info"><span class="metric-label" title="${esc(metric.name)}">${esc(metric.name)}</span><span class="metric-value"><b>${money(value)}</b> / ${money(metric.goal)}</span></div>`:act("settings","添加指标","plus",`data-index="${index}" aria-label="添加 KPI 指标 ${index+1}"`,"button empty-metric");
    return `<div class="metric" style="--metric-ink:${metricInk[index]}">${track}${label}</div>`;
  }).join("");
}
function salarySummary(companies) {
  const values=companies.map(c=>c.offer?.salary).filter(Number.isFinite);
  const summary=values.length?[Math.min(...values),Math.max(...values),values.reduce((a,b)=>a+b,0)/values.length]:[];
  return ["最低月薪","最高月薪","平均月薪"].map((label,i)=>`<div><span>${label}</span><strong>${summary.length?`¥${money(summary[i])}`:"—"}</strong></div>`).join("");
}
function companyHeader(c) {
  const status=`<select class="status" aria-label="${esc(c.name)}的状态" data-status="${esc(c.id)}" data-state="${esc(c.status)}">${options(statuses,c.status)}</select>`;
  return `<div class="company-head"><div class="company-copy">${act("company",esc(c.name),null,attr("id",c.id),"company-name")}${c.job?`<p class="company-meta">${esc(c.job)}</p>`:""}</div>${status}</div>`;
}
function researchCard(c) {
  return `<article class="company">${companyHeader(c)}${c.info?`<p class="company-meta company-info">${esc(c.info)}</p>`:""}</article>`;
}
function trackingCard(c) {
  const versions=[...(c.versions||[])].sort((a,b)=>a.date.localeCompare(b.date));
  const timeline=versions.length?`<h5>简历时间线</h5><div class="timeline">${versions.map(v=>`<div>${act("version",esc(v.name),null,`${attr("id",c.id)} ${attr("version",v.id)}`,"company-name")}<time datetime="${esc(v.date)}">${esc(v.date)}</time><p>${esc(v.note)}</p></div>`).join("")}</div>`:"";
  return `<article class="detail">${companyHeader(c)}${c.resume?`<h5>投递简历</h5><p class="review">${esc(c.resume)}</p>`:""}${timeline}${c.review?`<h5>面试复盘</h5><p class="review">${esc(c.review)}</p>`:""}<div class="detail-actions">${act("version","简历版本","plus",attr("id",c.id))}${act("review","简历与复盘","edit",attr("id",c.id))}</div></article>`;
}
function matchScale(offer) {
  const entries=Object.keys(matches).filter(key=>Number.isFinite(offer[key])).sort((a,b)=>offer[a]-offer[b]);
  const groups=[];
  for(const key of entries){
    const group=groups.at(-1);
    if(group && offer[key]-offer[group.at(-1)]<6) group.push(key);
    else groups.push([key]);
  }
  const markers=groups.map(group=>group.map((key,i)=>{
    const offset=(i-(group.length-1)/2)*8;
    return `<span class="match-marker" data-dimension="${key}" style="--match:${matchColors[key]};--score:${offer[key]}%;--y:${13+offset}px"></span>`;
  }).join("")).join("");
  const legend=Object.entries(matches).map(([key,label])=>`<span><i style="--match:${matchColors[key]}" aria-hidden="true"></i>${label}<strong>${offer[key]??"—"}</strong></span>`).join("");
  return `<div class="match" aria-label="匹配度"><div class="match-scale" aria-hidden="true"><span>0</span><div class="match-line">${markers}</div><span>100</span></div><div class="match-key">${legend}</div></div>`;
}
function offerCard(c) {
  const offer=c.offer||{};
  const info=[["固定月薪",Number.isFinite(offer.salary)?`¥${money(offer.salary)}`:""],["入职日期",offer.start],["工作地址",offer.address],["福利与奖金",offer.benefits]];
  return `<article class="detail">${companyHeader(c)}${matchScale(offer)}<dl class="offer-fields">${info.map(([label,value],i)=>`<div class="${i>1?"wide":""}"><dt>${label}</dt><dd>${esc(value||"—")}</dd></div>`).join("")}</dl><div class="detail-actions">${act("offer","编辑 Offer","edit",attr("id",c.id))}</div></article>`;
}
function zoneCard(role,companies,id,stage) {
  const list=companies.filter(c=>c.zone===id);
  const add=stage==="research"?act("add-company","","plus",`${attr("role",role.id)} ${attr("zone",id)} aria-label="添加公司到${zones[id]}" title="添加公司"`,"icon-button"):"";
  const content=list.map(stage==="tracking"?trackingCard:stage==="offers"?offerCard:researchCard).join("");
  return `<section class="zone ${id}"><header class="zone-heading"><h4>${zones[id]}${list.length?`<b>${list.length}</b>`:""}</h4>${add}</header>${content}</section>`;
}

function roleCard(role,companies,stage) {
  const color=(palette[role.color]||palette.teal)[1];
  const exploration=role.exploration||{};
  const catalog=skillCatalog();
  const skillList=roleSkills(role).map(skill=>`<label class="skill-check"><input type="checkbox" data-skill-role="${esc(role.id)}" data-skill-name="${esc(skill.name)}"${skill.has?" checked":""}>${skillTag(skill.name,catalog[skill.name])}<small>${skill.has?"有":"无"}</small></label>`).join("");
  const scores=["interest","ability","strength"].map(key=>[key,matches[key]]).map(([key,label])=>`<div class="explore-score"><dt>${label}</dt><dd>${exploration[key]===undefined?"—":`${exploration[key]}<small> / 100</small>`}</dd></div>`).join("");
  const jd=role.jd.length?`<p class="role-jd">${role.jd.map(esc).join(" · ")}</p>`:"";
  return `<article class="role-column" data-role-card="${esc(role.id)}" style="--role:${color};--role-soft:color-mix(in srgb,${color} 5%,white);--role-strong:color-mix(in srgb,${color} 14%,white)">
    <div class="role-entry" data-selected="${selectedRoleId===role.id}">
      <button type="button" class="role-open" data-action="open-companies" data-id="${esc(role.id)}" >${esc(role.name||"填写岗位倾向")}</button>
      ${act("role","编辑",null,attr("id",role.id),"role-edit")}
      ${jd}
      ${companies.length?`<span class="role-count">${companies.length} 家公司</span>`:""}
    </div>
    <section class="exploration" aria-label="${esc(role.name||"岗位")}探索">
      <div class="explore-head">${act("exploration","编辑",null,attr("id",role.id),"role-edit")}</div>
      <dl class="explore-details">
        <div><dt>技能要求</dt><dd>${esc(exploration.requirements||"—")}</dd></div>
        <div><dt>关键领域技能</dt><dd>${skillList}${act("role-skills","选择技能标签",null,attr("id",role.id),"role-edit")}</dd></div>
        <div><dt>我的优势 / 作品集</dt><dd>${esc(exploration.portfolio||"—")}</dd></div>
      </dl>
      <dl class="explore-scores">${scores}</dl>
    </section>
  </article>`;
}


function paintSelects() {
  document.querySelectorAll("select").forEach(select=>{
    const isStatus=select.hasAttribute("data-status")||select.name==="status";
    const isZone=select.hasAttribute("data-company-zone")||select.name==="zone";
    if(!isStatus&&!isZone) return;
    const colors=isStatus?statusColors:zoneColors;
    const [background,color]=colors[select.value]||["#edf0f4","#536474"];
    select.style.backgroundColor=background;
    select.style.color=color;
    select.style.borderColor=background;
    for(const option of select.options){
      const pair=colors[option.value]||["white","#283b49"];
      option.style.backgroundColor=pair[0];
      option.style.color=pair[1];
    }
  });
}
function trackingStage(company) {
  const status=company.status==="pending"?company.pausedStatus||"watch":company.status;
  const index=progressStages.findIndex(stage=>stage.states.includes(status));
  return Math.max(index,0);
}
function progressZone(zone) {
  const companies=state.companies.filter(company=>company.zone===zone);
  const rows=companies.map(company=>{
    const column=trackingStage(company);
    const style=company.status==="rejected"?"rejected":column>=3?"result":"active";
    const title=company.name+" · "+statuses[company.status]+(company.attention?" · 重点关注":"")+" · 单击关注，双击取消";
    return `<div class="progress-row"><button type="button" data-action="focus-company" data-id="${esc(company.id)}" aria-pressed="${Boolean(company.attention)}" class="company-bar ${style}${company.attention?" attention":""}" style="grid-column:${column+1}" title="${esc(title)}" aria-label="${esc(title)}">${esc(company.name)}</button></div>`;
  }).join("");
  return `<section class="progress-zone"><h3>${zones[zone]}</h3><div class="progress-lanes" data-progress-zone="${zone}" tabindex="0" role="region" aria-label="${zones[zone]}公司进度">${rows||'<p class="progress-empty">暂无公司</p>'}</div></section>`;
}

function dateColor(date) {
  const day=Math.floor(Date.parse(date+"T00:00:00Z")/86400000);
  const hue=((day*137.508)%360+360)%360;
  return [`hsl(${hue.toFixed(2)} 45% 91%)`,`hsl(${hue.toFixed(2)} 30% 32%)`];
}
function applicationTable() {
  const companies=state.companies.filter(company=>trackingGroups.applications.states.includes(company.status));
  const rows=companies.map(company=>{
    const date=applicationBatch.plannedDate(company);
    const color=date?dateColor(date):["#f4f6f8","#6c7c89"];
    const link=company.applicationLink??company.jobUrl??"";
    const url=safeUrl(link);
    return `<tr><td class="application-company"><a href="${rolePath("research",company.roleId)}">${esc(company.name)}</a>${company.applicationDraft?'<small class="application-hint">已保存投递草稿</small>':""}</td>
      <td>${companyCell(company,"job","岗位名称")}</td>
      <td>${companyCell(company,"resume","简历版本")}</td>
      <td><div class="application-link-cell">${companyCell({...company,applicationLink:link},"applicationLink","投递链接")}${url?`<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开</a>`:""}</div></td>
      <td>${companyCell(company,"referral","内推码／人")}</td>
      <td><button type="button" id="application-date-${esc(company.id)}" class="date-cell" data-action="open-date" data-id="${esc(company.id)}" aria-label="${esc(company.name)} · 计划投递日${date?" "+esc(date):""}" style="--date-bg:${color[0]};--date-fg:${color[1]}">${date?esc(date):"选择日期"}</button></td></tr>`;
  }).join("");
  return `<div class="application-table-scroll"><table class="company-table application-table"><colgroup><col style="width:18%"><col style="width:18%"><col style="width:16%"><col style="width:20%"><col style="width:15%"><col style="width:13%"></colgroup><thead><tr>${["公司名称","岗位名称","简历版本","投递链接","内推码／人","计划投递日"].map(label=>`<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${rows||'<tr><td colspan="6" class="table-empty">暂无待投递公司</td></tr>'}</tbody></table></div>`;
}

let applicationProgressKey="";
function renderApplicationProgress(force=false) {
  const batch=applicationBatch.snapshot(state,today());
  const key=JSON.stringify([sharedMode,$("application-dialog").open,batch]);
  if(!force&&key===applicationProgressKey) return;
  applicationProgressKey=key;
  $("application-actions").innerHTML=sharedMode
    ? `<button type="button" class="button" data-action="refresh-tracking">刷新</button>
       <button type="button" class="button application-progress" data-action="application-details">
         <span>填写详情</span><progress aria-label="今日填写进度" value="${batch.processed}" max="${batch.total||1}"></progress><span>${batch.processed}/${batch.total}</span>
       </button>`
    : '<a class="button" href="/work/#career-workbench">返回作品展示</a>';
  if(!$("application-dialog").open) return;
  const rows=batch.jobs.map(job=>{
    const draft=safeUrl(job.draftUrl);
    const url=safeUrl(job.url);
    const link=draft||url;
    const action=draft?"打开草稿":"打开岗位页";
    return `<tr><td>${esc(job.name)}${job.job?`<small>${esc(job.job)}</small>`:""}</td>
      <td><span class="application-result" data-status="${esc(job.status)}">${esc(applicationBatch.labels[job.status]||"需人工核对")}</span></td>
      <td>${esc(job.note)}${job.browserTab?`<small>原标签页：${esc(job.browserTab)}</small>`:""}</td>
      <td>${link?`<a class="source-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${action}</a>`:""}</td></tr>`;
  }).join("");
  $("application-details").innerHTML=`<p class="application-summary" role="status">${batch.date} · 已处理 ${batch.processed}/${batch.total}</p>
    <div class="application-table-scroll"><table class="company-table application-result-table"><thead><tr>
      <th scope="col">公司名称</th><th scope="col">填写情况</th><th scope="col">备注</th><th scope="col">操作</th>
    </tr></thead><tbody>${rows||'<tr><td colspan="4" class="table-empty">今天无待投递岗位</td></tr>'}</tbody></table></div>`;
}

const interviewNotes = {project:"小作品／项目",networking:"岗位了解／Networking",interviewQuestions:"问题准备",reviewSummary:"内容总结"};
function interviewNoteCell(company,key) {
  const content=company[key]||"";
  return `<div class="long-note"><p class="long-note-preview">${esc(content)}</p>${act("interview-note","", "plus",`data-id="${esc(company.id)}" data-note="${key}" aria-label="展开${esc(company.name)} · ${interviewNotes[key]}"`,"icon-button")}</div>`;
}
function interviewTable() {
  const companies=state.companies.filter(company=>trackingGroups.interviews.states.includes(company.status));
  const rows=companies.map(company=>{
    const role=state.roles.find(role=>role.id===company.roleId);
    const skills=company.interviewSkills??roleSkills(role).map(skill=>skill.name).join("\n");
    return `<tr><td class="application-company"><a href="${rolePath("research",company.roleId)}">${esc(company.name)}</a></td>
      <td>${companyCell(company,"job","岗位名称")}</td>
      <td>${skillCell(company,skills)}</td>
      <td>${interviewNoteCell(company,"project")}</td>
      <td>${interviewNoteCell(company,"networking")}</td>
      <td>${interviewNoteCell(company,"interviewQuestions")}</td></tr>`;
  }).join("");
  return `<div class="application-table-scroll interview-table-scroll"><table class="company-table interview-table"><colgroup><col style="width:16%"><col style="width:15%"><col style="width:18%"><col style="width:15%"><col style="width:18%"><col style="width:18%"></colgroup><thead><tr>${["公司名称","岗位名称","关键领域技能","小作品／项目","岗位了解／Networking","问题准备"].map(label=>`<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${rows||'<tr><td colspan="6" class="table-empty">暂无待面试公司</td></tr>'}</tbody></table></div>`;
}
function interviewNoteEditor(company,key) {
  if(!Object.hasOwn(interviewNotes,key)) return;
  openEditor(company.name+" · "+interviewNotes[key],
    field(interviewNotes[key],"content",company[key],{type:"textarea",full:true}),
    data=>patchCompany(company.id,{[key]:data.content}));
  dialog.classList.add("large-editor");
}

const skillColors = {blue:["雾蓝","#e1edf8","#345f88"],green:["松绿","#deeee5","#35674d"],purple:["紫色","#ebe3f5","#715091"],orange:["暖橙","#f8e9d9","#895c31"],rose:["莓红","#f5e1e8","#914d66"],teal:["青色","#def0f0","#356e70"]};
function skillNames(value) {
  return [...new Set(String(value||"").split(/[\n,，、]+/).map(name=>name.trim().replace(/^#+/,"").trim()).filter(Boolean))];
}
function prototypeSkillNames(plan) {
  return Array.isArray(plan?.keySkillTags)?plan.keySkillTags:skillNames(plan?.keySkills);
}
function inheritedSkills(role) {
  return new Set((role.prototypes||[]).flatMap(prototypeSkillNames));
}
function roleSkills(role) {
  if(!role) return [];
  const skills=new Map((role.exploration?.skills||[]).map(skill=>[skill.name,skill]));
  const flags=role.exploration?.prototypeSkillHas||{};
  for(const name of inheritedSkills(role)){
    if(!skills.has(name)) skills.set(name,{name,has:flags[name]===true});
  }
  return [...skills.values()];
}
function skillCatalog() {
  const tags=Object.assign(Object.create(null),state.skillTags||{});
  const names=[...state.roles.flatMap(role=>roleSkills(role).map(skill=>skill.name)),...state.companies.flatMap(company=>skillNames(company.interviewSkills))];
  for(const raw of names) for(const name of skillNames(raw)) if(!Object.hasOwn(tags,name)){
    let hash=0; for(const character of name) hash=(hash*31+character.codePointAt(0))>>>0;
    tags[name]=Object.keys(skillColors)[hash%Object.keys(skillColors).length];
  }
  return tags;
}
function skillTag(name,color) {
  const [,background,foreground]=skillColors[color]||skillColors.blue;
  return `<span class="skill-tag" style="--tag-bg:${background};--tag-fg:${foreground}">#${esc(name)}</span>`;
}
function skillCell(company,skills) {
  const catalog=skillCatalog();
  return `<button type="button" class="skill-cell" data-action="choose-skills" data-id="${esc(company.id)}" aria-label="${esc(company.name)} · 选择技能标签">${skillNames(skills).map(name=>skillTag(name,catalog[name])).join("")||'<span class="skill-placeholder">选择技能标签</span>'}</button>`;
}
function skillChoice(name,color,selected=false,locked=false) {
  return `<label class="skill-choice"><input type="checkbox" name="skill-choice" value="${esc(name)}"${selected?" checked":""}${locked?" disabled":""}>${skillTag(name,color)}</label>`;
}
function skillEditor(company,roleTarget,prototypeSlot) {
  const role=roleTarget||state.roles.find(role=>role.id===company.roleId);
  const editingPrototype=prototypeSlot!==undefined;
  const plan=editingPrototype?role.prototypes?.[prototypeSlot]:null;
  const defaults=roleSkills(role).map(skill=>skill.name);
  const selected=editingPrototype?prototypeSkillNames(plan):
    company?.interviewSkills==null?defaults:skillNames(company.interviewSkills);
  const inherited=roleTarget&&!editingPrototype?inheritedSkills(role):new Set();
  const catalog=skillCatalog();
  const subject=editingPrototype?plan?.identity||`原型 ${prototypeSlot+1}`:roleTarget?roleTarget.name||"岗位":company.name;
  openEditor(subject+" · 技能标签",`<div class="full tag-create">${field("新建技能","new-skill","")}${field("颜色","skill-color","blue",{items:Object.fromEntries(Object.entries(skillColors).map(([id,value])=>[id,value[0]]))})}${act("create-tag","创建",null)}</div><fieldset class="full tag-library"><legend>选择已有技能</legend>${inherited.size?'<p class="skill-placeholder">原型卡中的标签在对应卡片调整。</p>':""}<div id="skill-choices">${Object.entries(catalog).map(([name,color])=>skillChoice(name,color,selected.includes(name),inherited.has(name))).join("")}</div></fieldset>`,()=>{
    const names=[...editor.querySelectorAll('[name="skill-choice"]:checked')].map(input=>input.value);
    if(roleTarget){
      const previous=state.roles.find(item=>item.id===roleTarget.id);
      if(!previous)return false;
      if(editingPrototype){
        const prototypes=Array.from({length:3},(_,slot)=>slot===prototypeSlot
          ?{...previous.prototypes?.[slot],keySkillTags:names}:previous.prototypes?.[slot]??null);
        return commit({...state,skillTags:skillDraft,roles:state.roles.map(item=>item.id===previous.id?{...item,prototypes}:item)});
      }
      const previousSkills=new Map((previous.exploration?.skills||[]).map(skill=>[skill.name,skill]));
      const skills=names.filter(name=>!inherited.has(name)||previousSkills.has(name))
        .map(name=>previousSkills.get(name)||{name,has:previous.exploration?.prototypeSkillHas?.[name]===true});
      return commit({...state,skillTags:skillDraft,roles:state.roles.map(item=>item.id===previous.id?{...item,exploration:{...item.exploration,skills}}:item)});
    }
    const previous=state.companies.find(item=>item.id===company.id);
    if(!previous) return false;
    return commit({...state,skillTags:skillDraft,companies:state.companies.map(item=>item.id===company.id?{...item,interviewSkills:names.join("\n")}:item)});
  });
  skillDraft=catalog;
  dialog.classList.add("skills-editor");
  const colorSelect=editor.elements.namedItem("skill-color");
  for(const option of colorSelect.options){option.style.backgroundColor=skillColors[option.value][1];option.style.color=skillColors[option.value][2];}
  paintSkillColor(colorSelect);
}
function paintSkillColor(select){select.style.backgroundColor=skillColors[select.value][1];select.style.color=skillColors[select.value][2];}
let skillDraft={};
function createSkillTag() {
  const input=editor.elements.namedItem("new-skill");
  const name=input.value.trim().replace(/^#+/,"").trim();
  if(!name){input.focus();return;}
  if(skillNames(name).length!==1){notify("请每次创建一个技能标签。");return;}
  const existing=[...editor.querySelectorAll('[name="skill-choice"]')].find(item=>item.value===name);
  if(existing){existing.checked=true;existing.focus();input.value="";return;}
  const color=editor.elements.namedItem("skill-color").value;
  skillDraft={...skillDraft,[name]:color};
  $("skill-choices").insertAdjacentHTML("beforeend",skillChoice(name,color,true));
  input.value="";input.focus();
}

const reviewResults={pending:"待回复",passed:"通过",failed:"不通过"};
const reviewColors={pending:["#f8edce","#805f22"],passed:["#deeee4","#35694c"],failed:["#f8e0e4","#963f52"]};
function reviewTable() {
  const companies=state.companies.filter(company=>trackingGroups.reviews.states.includes(company.status));
  const rows=companies.map(company=>{
    const result=company.interviewResult||"pending";
    const [bg,fg]=reviewColors[result]||reviewColors.pending;
    const recording=company.recordingLink||"";
    const url=safeUrl(recording);
    return `<tr><td class="application-company"><a href="${rolePath("research",company.roleId)}">${esc(company.name)}</a></td><td>${companyCell(company,"job","岗位名称")}</td>
      <td><select class="review-result" data-company-id="${esc(company.id)}" data-company-field="interviewResult" aria-label="${esc(company.name)} · 面试情况" style="background:${bg};color:${fg}">${Object.entries(reviewResults).map(([id,label])=>`<option value="${id}"${result===id?" selected":""} style="background:${reviewColors[id][0]};color:${reviewColors[id][1]}">${label}</option>`).join("")}</select></td>
      <td class="summary-cell">${interviewNoteCell(company,"reviewSummary")}</td>
      <td><div class="application-link-cell">${companyCell(company,"recordingLink","录音链接")}${url?`<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开</a>`:""}</div></td>
      <td><button class="deep-review-cell" type="button" data-action="deep-review" data-id="${esc(company.id)}" aria-label="${esc(company.name)} · 深度复盘卡"><span>${esc(company.review?.split("\n").find(line=>line.trim())?.replace(/^#+\s*/,"")||"深度复盘卡")}</span>${icon("plus")}</button></td></tr>`;
  }).join("");
  return `<div class="application-table-scroll review-table-scroll"><table class="company-table review-table"><colgroup><col style="width:16%"><col style="width:15%"><col style="width:13%"><col style="width:20%"><col style="width:17%"><col style="width:19%"></colgroup><thead><tr>${["公司名称","岗位名称","面试情况","内容总结","录音链接","深度复盘卡"].map(label=>`<th scope="col">${label}</th>`).join("")}</tr></thead><tbody>${rows||'<tr><td colspan="6" class="table-empty">暂无待复盘公司</td></tr>'}</tbody></table></div>`;
}
function markdownInline(text,highlight) {
  return esc(text).split(/(`[^`]+`)/g).map((part,index)=>{
    if(index%2) return `<code>${part.slice(1,-1)}</code>`;
    let formatted=part.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/\*([^*]+)\*/g,"<em>$1</em>");
    if(highlight) formatted=formatted.replace(/==([^=]+)==/g,"<mark>$1</mark>");
    return formatted.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(_,label,url)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`);
  }).join("");
}
function markdownHtml(text,resolveImage,highlight=false) {
  let code=false,list="";
  const inline=value=>markdownInline(value,highlight);
  return String(text||"").split("\n").map(line=>{
    const item=line.match(/^([-*]|\d+\.)\s+(.*)/);
    const kind=item?(item[1].endsWith(".")?"ol":"ul"):"";
    const close=!code&&list&&list!==kind?`</${list}>`:"";
    if(close)list="";
    if(/^```/.test(line)){code=!code;return close+(code?"<pre><code>":"</code></pre>");}
    if(code)return esc(line)+"\n";
    const image=resolveImage&&line.match(/^!\[([^\]]*)\]\(attachment:([a-f0-9-]{36})\)$/);
    const src=image&&resolveImage(image[2]);
    if(src) return close+`<p><img src="${esc(src)}" alt="${esc(image[1])}"></p>`;
    if(item){const open=list===kind?"":`<${kind}>`;list=kind;return close+open+`<li>${inline(item[2])}</li>`;}
    const heading=line.match(/^(#{1,3})\s+(.*)/);
    if(heading)return close+`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if(/^>\s?/.test(line))return close+`<blockquote>${inline(line.replace(/^>\s?/,""))}</blockquote>`;
    return close+(line.trim()?`<p>${inline(line)}</p>`:"<br>");
  }).join("")+(code?"</code></pre>":"")+(list?`</${list}>`:"");
}
function deepReviewEditor(company) {
  const tools=[["heading","H","标题（Ctrl+Alt+1）"],["bold","B","加粗（Ctrl+B）"],["italic","I","斜体（Ctrl+I）"],["list","列表","列表（Ctrl+Shift+7）"],["quote","引用","引用（Ctrl+Shift+9）"],["link","链接","链接（Ctrl+K）"],["code","代码","代码（Ctrl+E）"]];
  openEditor(company.name+" · 深度复盘卡",`<div class="full markdown-toolbar" role="toolbar" aria-label="Markdown 格式">${tools.map(([format,label,title])=>`<button class="button" type="button" data-action="markdown-format" data-format="${format}" title="${title}" aria-label="${title}">${label}</button>`).join("")}<label class="preview-toggle"><input type="checkbox" id="markdown-preview-toggle" checked>预览</label></div><div class="full markdown-layout"><label class="field">编辑<textarea name="content" id="markdown-source" aria-label="深度复盘内容" spellcheck="false">${esc(company.review)}</textarea></label><section class="markdown-preview" aria-label="复盘预览"><h3>预览</h3><div id="markdown-preview">${markdownHtml(company.review)}</div></section></div>`,data=>patchCompany(company.id,{review:data.content}));
  dialog.classList.add("large-editor","markdown-editor");
}
function formatMarkdown(format) {
  const source=$("markdown-source");
  if(!source)return;
  const start=source.selectionStart,end=source.selectionEnd,selected=source.value.slice(start,end);
  const formats={bold:["**","**"],italic:["*","*"],link:["[","](https://)"],code:["`","`"]};
  if(formats[format]){
    const [before,after]=formats[format];
    source.setRangeText(before+selected+after,start,end,"select");
    source.setSelectionRange(start+before.length,start+before.length+selected.length);
  }else{
    const lineStart=source.value.lastIndexOf("\n",start-1)+1;
    const prefix={heading:"# ",list:"- ",quote:"> "}[format];
    source.setRangeText(prefix,lineStart,lineStart,"end");
    source.setSelectionRange(start+prefix.length,end+prefix.length);
  }
  source.focus();$("markdown-preview").innerHTML=markdownHtml(source.value);
}
editor.addEventListener("keydown",event=>{
  if(event.target.id==="markdown-source"&&(event.ctrlKey||event.metaKey)){
    const format=event.altKey&&event.code==="Digit1"?"heading":event.shiftKey&&event.code==="Digit7"?"list":event.shiftKey&&event.code==="Digit9"?"quote":!event.altKey&&!event.shiftKey?{b:"bold",i:"italic",k:"link",e:"code"}[event.key.toLowerCase()]:null;
    if(format){event.preventDefault();formatMarkdown(format);}
  }
  if(event.target.name==="new-skill"&&event.key==="Enter"){event.preventDefault();createSkillTag();}
});
editor.addEventListener("input",event=>{
  if(event.target.id==="markdown-source")$("markdown-preview").innerHTML=markdownHtml(event.target.value);
});
editor.addEventListener("change",event=>{
  if(event.target.name==="skill-color")paintSkillColor(event.target);
  if(event.target.id==="markdown-preview-toggle"){
    editor.querySelector(".markdown-preview").hidden=!event.target.checked;
    editor.querySelector(".markdown-layout").classList.toggle("edit-only",!event.target.checked);
  }
});
function setCompanyAttention(button,value) {
  const company=state.companies.find(company=>company.id===button.dataset.id);
  if(!company||company.attention===value) return;
  // Keep the same button through both clicks so the browser can emit dblclick.
  if(patchCompany(company.id,{attention:value},value?"已设为重点关注":"已取消重点关注",false)){
    button.classList.toggle("attention",value);
    button.setAttribute("aria-pressed",String(value));
    const title=company.name+" · "+statuses[company.status]+(value?" · 重点关注":"")+" · 单击关注，双击取消";
    button.title=title;
    button.setAttribute("aria-label",title);
  }
}
document.addEventListener("dblclick",event=>{
  const button=event.target.closest('[data-action="focus-company"]');
  if(button){event.preventDefault();setCompanyAttention(button,false);}
});
function openDate(company) {
  calendarCompanyId=company.id;
  calendarMonth=(applicationBatch.plannedDate(company)||today()).slice(0,7);
  renderCalendar();
  $("date-dialog").showModal();
}
function renderCalendar() {
  const company=state.companies.find(item=>item.id===calendarCompanyId);
  if(!company) return;
  const [year,month]=calendarMonth.split("-").map(Number);
  const first=new Date(Date.UTC(year,month-1,1));
  const offset=(first.getUTCDay()+6)%7;
  const current=today();
  const buttons=Array.from({length:42},(_,index)=>{
    const date=new Date(Date.UTC(year,month-1,index-offset+1));
    const value=date.toISOString().slice(0,10);
    const outside=date.getUTCMonth()!==month-1;
    return act("pick-date",String(date.getUTCDate()),null,`data-date="${value}" aria-label="${value}" aria-pressed="${applicationBatch.plannedDate(company)===value}"`,"calendar-day"+(outside?" outside":"")+(value===current?" today":""));
  }).join("");
  $("calendar").innerHTML=`<header class="dialog-head"><h2 id="calendar-title">计划投递日</h2>${act("close-date","","close",'aria-label="关闭日期选择"',"icon-button")}</header><div class="calendar-month">${act("calendar-month","上月",null,'data-step="-1"')}<strong>${year}年${month}月</strong>${act("calendar-month","下月",null,'data-step="1"')}</div><div class="calendar-grid"><div class="calendar-week">${["一","二","三","四","五","六","日"].map(day=>`<span>${day}</span>`).join("")}</div><div class="calendar-days">${buttons}</div></div><footer class="calendar-footer">${act("pick-date","清除日期",null,'data-date=""')}${act("pick-date","今天",null,`data-date="${current}"`)}</footer>`;
}
function renderTracking() {
  const visible=page()==="tracking";
  $("tracking-home").hidden=!visible||Boolean(selectedTrackingGroup);
  $("tracking-detail").hidden=!visible||!selectedTrackingGroup;
  if(!visible) return;
  $("role-overview").hidden=true;
  $("company-board").hidden=true;
  if(selectedTrackingGroup){
    $("tracking-detail-title").textContent=trackingGroups[selectedTrackingGroup].name;
    $("application-actions").hidden=selectedTrackingGroup!=="applications";
    if(selectedTrackingGroup==="applications") renderApplicationProgress();
    $("tracking-detail-content").innerHTML=selectedTrackingGroup==="applications"?applicationTable():selectedTrackingGroup==="interviews"?interviewTable():reviewTable();
    return;
  }
  $("tracking-cards").innerHTML=Object.entries(trackingGroups).map(([id,group])=>{
    const count=state.companies.filter(company=>group.states.includes(company.status)).length;
    return `<a class="tracking-card" href="#tracking/${id}"><span>${group.name}</span><span><strong>${count}</strong> 家</span></a>`;
  }).join("");
  const scrollPositions=new Map(Array.from($("progress-chart").querySelectorAll("[data-progress-zone]"),node=>[node.dataset.progressZone,node.scrollTop]));
  $("progress-chart").innerHTML=`<div class="progress-chart-body"><div class="progress-header"><div></div><div class="progress-columns"><div class="progress-phase phase-first">投递与面试</div><div class="progress-phase phase-second">结果与选择</div>${progressStages.map(item=>`<div class="progress-stage">${item.name}</div>`).join("")}</div></div>${progressZone("stretch")}${progressZone("comfort")}<div class="review-marker"><span>复盘点</span></div></div><aside class="progress-legend"><span><i class="legend-rejected"></i>已拒绝</span><span><i class="legend-active"></i>推进中</span><span><i class="legend-result"></i>结果推进中</span><span><i class="legend-attention"></i>重点关注</span></aside>`;
  $("progress-chart").querySelectorAll("[data-progress-zone]").forEach(node=>{node.scrollTop=scrollPositions.get(node.dataset.progressZone)||0;});
}
function refreshSavedState(message="已刷新") {
  if(sharedMode) return refreshSharedState(message);
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved?.roles&&saved?.companies&&saved?.kpis) state=withoutBuiltInExamples(saved);
    if(!dialog.open&&!$("date-dialog").open) render();
    if(message) notify(message);
  }catch { notify("读取失败，请重试。"); }
}
window.addEventListener("storage",event=>{
  if(event.key===key) refreshSavedState("");
});
window.addEventListener("focus",()=>{
  if(sharedMode||(page()==="tracking"&&!dialog.open&&!$("date-dialog").open)) refreshSavedState("");
});

let sharedRefreshPending=false;
function editingSharedState(){
  return document.querySelector(".research-company-table.is-resizing,dialog[open]:not(#application-dialog)")||
    document.activeElement?.matches("input,textarea,select,[contenteditable=true]");
}
async function refreshSharedState(message=""){
  if(sharedRefreshPending||editingSharedState()) return;
  sharedRefreshPending=true;
  try {
    const response=await fetch("/api/state",{cache:"no-store",signal:AbortSignal.timeout(3000)});
    if(!response.ok) throw new Error("本地数据库不可用。");
    const snapshot=await response.json();
    if(snapshot.revision>=sharedRevision&&!editingSharedState()){
      const changed=snapshot.revision!==sharedRevision;
      acceptShared(snapshot);
      if(changed){state=prepareState(snapshot.state);render();}
      else if(page()==="tracking"&&selectedTrackingGroup==="applications") renderApplicationProgress();
    }
    if(message) notify(message);
  } catch {
    if(message) notify("无法刷新，请检查本地工作台服务。");
  } finally { sharedRefreshPending=false; }
}
if(sharedMode) setInterval(()=>{if(!document.hidden) refreshSharedState();},1500);

function hasLegacyBackup(){
  try { return Boolean(localStorage.getItem(key)||null); }
  catch { return false; }
}
function downloadBackup(data,label,inspiration){
  const file=new Blob([JSON.stringify({format:"career-workbench",version:1,state:data,inspiration},null,2)],{type:"application/json"});
  const url=URL.createObjectURL(file);
  const link=document.createElement("a");
  link.href=url;
  link.download=`workbench-${label}-${today()}.json`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function updateDataPanel(){
  $("data-mode").textContent=sharedMode
    ? (!sharedReady?"本地数据库未连接。":sharedInitialized?"此网页与 Agent 共用本地数据库。":"数据库为空。可导入旧版备份，或开始添加记录。")
    : "公开体验的数据只保存在当前浏览器。你可以导出当前浏览器的体验数据。";
  $("export-legacy").hidden=!sharedMode||!hasLegacyBackup();
  $("open-shared").hidden=true;
  $("export-data").disabled=sharedMode&&!sharedReady;
  $("import-data").hidden=!sharedMode||!sharedReady||sharedInitialized;
}
$("open-data").addEventListener("click",()=>{
  $("data-feedback").textContent="";
  if(sharedMode){
    try {
      const snapshot=sharedRequest("GET");
      if(snapshot.revision!==sharedRevision){state=prepareState(snapshot.state);render();}
      acceptShared(snapshot);
    } catch { sharedReady=false; }
  }
  updateDataPanel();
  $("data-dialog").showModal();
});
$("close-data").addEventListener("click",()=>$("data-dialog").close());
const inspirationPad=openInspirationPad({sharedMode,request:sharedRequest,today,markdownHtml});
$("export-data").addEventListener("click",()=>{
  try { downloadBackup(state,sharedMode?"local":"browser",inspirationPad.exportNotes()); }
  catch(error){ $("data-feedback").textContent=error.message; }
});
$("export-legacy").addEventListener("click",()=>downloadBackup(prepareState(readState()),"browser"));
$("import-data").addEventListener("click",()=>$("import-file").click());
$("import-file").addEventListener("change",async event=>{
  const file=event.target.files[0];
  if(!file) return;
  const feedback=$("data-feedback");
  try {
    if(file.size>128*1024*1024) throw new Error("备份超过 128 MB。");
    const backup=JSON.parse(await file.text());
    if(backup.format!=="career-workbench"||backup.version!==1||!Array.isArray(backup.state?.roles)||
       !Array.isArray(backup.state?.companies)||!Array.isArray(backup.state?.kpis)) throw new Error("请选择工作台导出的备份。");
    if(!sharedReady||sharedInitialized) throw new Error("只能向空数据库导入旧版备份。");
    const next=prepareState(backup.state);
    const route=backup.inspiration===undefined?"/api/state":"/api/state?backup=1";
    acceptShared(sharedRequest("PUT",{state:next,revision:0,inspiration:backup.inspiration},route));
    state=next;
    render();
    updateDataPanel();
    feedback.textContent=`已导入 ${next.roles.filter(role=>role.name).length} 个岗位、${next.companies.length} 条公司记录，以及备份中的其他工作台数据。`;
  } catch(error){ feedback.textContent=error.message; }
  finally { event.target.value=""; }
});
function rolePath(stage,roleId) {
  return "#"+stage+(roleId?"/"+encodeURIComponent(roleId):"");
}
function renderSidebar() {
  const directions=state.roles.filter(role=>role.name);
  $("stage-links").innerHTML=Object.entries(stages).map(([id,label])=>{
    if(id==="skills"||id==="landscape") return `<section class="nav-group"><div class="nav-heading"><a class="nav-stage" href="#${id}"${page()===id?' aria-current="page"':""}>${label}</a></div></section>`;
    const expanded=expandedStages.has(id);
    const children=id==="offers"?state.companies.filter(company=>company.status==="offer").map(company=>`<a class="nav-role" data-action="offer-link" data-id="${esc(company.id)}" href="${rolePath("offers",company.id)}"${page()==="offers"&&selectedOfferId===company.id?' aria-current="page"':""}>${esc(company.name)}</a>`).join(""):id==="tracking"?Object.entries(trackingGroups).map(([key,item])=>`<a class="nav-role" href="#tracking/${key}"${page()==="tracking"&&selectedTrackingGroup===key?' aria-current="page"':""}>${item.name}</a>`).join(""):directions.map(role=>`<a class="nav-role" href="${rolePath(id,role.id)}"${page()===id&&selectedRoleId===role.id?' aria-current="page"':""}>${esc(role.name)}</a>`).join("");
    return `<section class="nav-group"><div class="nav-heading"><a class="nav-stage" href="#${id}"${page()===id?' aria-current="page"':""}>${label}</a>${act("toggle-section","", "up",`data-stage="${id}" aria-label="${expanded?"折叠":"展开"}${label}" aria-expanded="${expanded}" aria-controls="nav-${id}"`,"nav-toggle")}</div><div class="nav-roles" id="nav-${id}"${expanded?"":" hidden"}>${children}</div></section>`;
  }).join("");
}
function companyCell(c,name,label,multiline=false) {
  const attrs=`data-company-field="${name}" data-company-id="${esc(c.id)}" aria-label="${esc(c.name||"新公司")} · ${label}"`;
  const value=esc(c[name]||"");
  return multiline?`<textarea ${attrs} rows="1">${value}</textarea>`:`<input ${attrs} value="${value}"${name==="name"?" required":""}>`;
}
function applicationDetails(company){
  const draft=company.applicationDraft;
  const receipt=company.applicationReceipt;
  if(!draft&&!receipt) return "";
  const info=receipt||draft;
  const url=safeUrl(info.url);
  const list=(label,values)=>Array.isArray(values)&&values.length
    ? `<div><strong>${label}</strong><ul>${values.map(value=>`<li>${esc(value)}</li>`).join("")}</ul></div>` : "";
  const drafts=draft?.answers?.length?`<dl>${draft.answers.map(answer=>`<dt>${esc(answer.question)}</dt><dd>${esc(answer.draft)}</dd>`).join("")}</dl>`:"";
  return `<details class="full application-details"><summary>${receipt?"投递回执":"投递草稿（未提交）"}</summary>
    <p>${esc(info.channel)}${info.resumeVersion?` · ${esc(info.resumeVersion)}`:""}${url?` · <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">打开投递页面</a>`:""}</p>
    ${receipt?`<p>${esc(receipt.submittedDate)} · ${esc(({success_page:"成功页面",confirmation_email:"确认邮件",user_confirmed:"用户确认"})[receipt.confirmation]||"")}</p><p>${esc(receipt.evidence)}</p>`:`${list("申请表必填项",draft.requiredFields)}${list("待确认",draft.missingItems)}${drafts}`}</details>`;
}
const companyColumns=[
  ["序号",4,36],["公司名称",18,100],["基本信息",16,84],["原型身份",18,112],
  ["难度区域",11,84],["状态",11,76],["备注",18,84],["详情",4,36]
];
const minCompanyRowHeight=30;
const maxCompanyRowHeight=280;
function companyTableSizes(roleId) {
  const key="career-workbench-company-table:"+roleId;
  let saved={};
  try { saved=JSON.parse(localStorage.getItem(key))||{}; } catch { /* Use default sizes. */ }
  const columns=saved.columns;
  return {
    key,
    columns:Array.isArray(columns)&&columns.length===companyColumns.length&&
      columns.every(width=>Number.isFinite(width)&&width>0)&&Math.abs(columns.reduce((a,b)=>a+b,0)-100)<.01
      ?columns:companyColumns.map(([,width])=>width),
    rows:new Map(Object.entries(saved.rows||{}).filter(([,height])=>Number.isInteger(height)&&
      height>=minCompanyRowHeight&&height<=maxCompanyRowHeight))
  };
}
function companyTable(role,list) {
  const identities=Array.from({length:3},(_,slot)=>role.prototypes?.[slot]?.identity?.trim()||"");
  const sizes=companyTableSizes(role.id);
  const rows=list.map((c,index)=>{
    const expanded=expandedCompanies.has(c.id);
    const detailsId="company-details-"+c.id;
    const selected=identities.some((name,slot)=>name&&String(slot)===c.prototypeSlot)?c.prototypeSlot:"";
    const prototypeOptions=identities.map((name,slot)=>name
      ? `<option class="prototype-tone" data-tone="${slot}" value="${slot}"${String(slot)===selected?" selected":""}>${esc(name)}</option>`:"").join("");
    return `<tr class="company-row" data-zone="${c.zone}" ${attr("company-row",c.id)} style="--company-row-height:${sizes.rows.get(c.id)||minCompanyRowHeight}px"><td class="company-row-number">${index+1}<button type="button" class="table-resize table-resize-row" aria-label="${esc(c.name)} · 调整行高" title="拖动或用上下方向键调整行高"></button></td><td class="name-cell">${companyCell(c,"name","公司名称")}</td><td>${companyCell(c,"info","基本信息",true)}</td>
      <td><select class="prototype-identity-select prototype-tone" data-company-prototype="${esc(c.id)}" data-tone="${selected}" aria-label="${esc(c.name)} · 原型身份" title="${esc(identities[selected]||"未选择")}"><option value="">未选择</option>${prototypeOptions}</select></td>
      <td><select data-company-zone="${esc(c.id)}" aria-label="${esc(c.name)} · 难度区域" data-zone-state="${esc(c.zone)}" class="difficulty">${options(zones,c.zone)}</select></td>
      <td><select class="status" data-status="${esc(c.id)}" data-state="${esc(c.status)}" aria-label="${esc(c.name)}的状态">${options(statuses,c.status)}</select></td>
      <td>${companyCell(c,"notes","备注",true)}</td><td class="expand-cell">${act("toggle-company","", "up",`data-id="${esc(c.id)}" aria-expanded="${expanded}" aria-controls="${detailsId}" aria-label="${expanded?"收起":"展开"}${esc(c.name)}详情"`,"row-toggle")}</td></tr>
      <tr class="company-details" id="${detailsId}"${expanded?"":" hidden"}><td colspan="8"><div class="jd-editor">
        <label>招聘岗位${companyCell(c,"job","招聘岗位")}</label>
        <label>招聘页面${companyCell(c,"jobUrl","招聘页面")}${safeUrl(c.jobUrl)?`<a class="source-link" target="_blank" rel="noopener noreferrer" href="${esc(c.jobUrl)}">打开招聘页面</a>`:""}</label>
        <label class="full">岗位 JD${companyCell(c,"jd","岗位 JD",true)}</label>
        <label class="full">岗位要求${companyCell(c,"requirements","岗位要求",true)}</label>
        ${applicationDetails(c)}
        <div class="full">${act("company","编辑公司",null,attr("id",c.id))}</div>
      </div></td></tr>`;
  }).join("");
  const headings=companyColumns.map(([label],index)=>index===companyColumns.length-1
    ?'<th scope="col"><span class="sr-only">详情</span></th>'
    :`<th scope="col">${label}<button type="button" class="table-resize table-resize-column" data-column="${index}" aria-label="${label} · 调整列宽" title="拖动或用左右方向键调整列宽"></button></th>`).join("");
  return `<div class="company-table-scroll"><table class="company-table research-company-table"><colgroup>${sizes.columns.map(width=>`<col style="width:${width}%">`).join("")}</colgroup><thead><tr>${headings}</tr></thead><tbody>${rows||'<tr><td colspan="8" class="table-empty">暂无公司</td></tr>'}</tbody></table></div>`;
}
function enableCompanyTableResize(table,roleId) {
  const sizes=companyTableSizes(roleId);
  const cols=table.querySelectorAll("col");
  let drag;
  const save=()=>{
    try { localStorage.setItem(sizes.key,JSON.stringify({columns:sizes.columns,rows:Object.fromEntries(sizes.rows)})); }
    catch { /* The layout remains usable when browser storage is unavailable. */ }
  };
  function resizeAction(handle) {
    if(handle.classList.contains("table-resize-row")){
      const row=handle.closest(".company-row");
      const start=row.getBoundingClientRect().height;
      return {axis:"y",apply(delta){
        const height=Math.round(Math.max(minCompanyRowHeight,Math.min(maxCompanyRowHeight,start+delta)));
        row.style.setProperty("--company-row-height",height+"px");
        sizes.rows.set(row.dataset.companyRow,height);
      }};
    }
    const index=Number(handle.dataset.column);
    const width=table.getBoundingClientRect().width;
    const left=sizes.columns[index];
    const right=sizes.columns[index+1];
    const leftMin=Math.min(left,companyColumns[index][2]*100/width);
    const rightMin=Math.min(right,companyColumns[index+1][2]*100/width);
    return {axis:"x",apply(delta){
      const shift=Math.max(leftMin-left,Math.min(right-rightMin,delta*100/width));
      sizes.columns[index]=left+shift;
      sizes.columns[index+1]=right-shift;
      cols[index].style.width=sizes.columns[index]+"%";
      cols[index+1].style.width=sizes.columns[index+1]+"%";
    }};
  }
  const position=(event,axis)=>axis==="x"?event.clientX:event.clientY;
  table.addEventListener("pointerdown",event=>{
    const handle=event.target.closest(".table-resize");
    if(!handle||event.button!==0||drag) return;
    event.preventDefault();
    handle.focus({preventScroll:true});
    const action=resizeAction(handle);
    drag={...action,id:event.pointerId,start:position(event,action.axis),moved:false};
    handle.setPointerCapture(event.pointerId);
    table.classList.add("is-resizing");
  });
  table.addEventListener("pointermove",event=>{
    if(drag?.id!==event.pointerId) return;
    const delta=position(event,drag.axis)-drag.start;
    if(delta||drag.moved){drag.apply(delta);drag.moved=true;}
  });
  table.addEventListener("lostpointercapture",event=>{
    if(drag?.id!==event.pointerId) return;
    if(drag.moved) save();
    drag=null;
    table.classList.remove("is-resizing");
  });
  table.addEventListener("keydown",event=>{
    const handle=event.target.closest(".table-resize");
    if(!handle||drag) return;
    const action=resizeAction(handle);
    const keys=action.axis==="x"?["ArrowLeft","ArrowRight"]:["ArrowUp","ArrowDown"];
    if(!keys.includes(event.key)) return;
    event.preventDefault();
    action.apply((event.key===keys[0]?-1:1)*(event.shiftKey?20:6));
    save();
  });
}
function renderCompanyBoard() {
  const role=state.roles.find(role=>role.id===selectedRoleId);
  $("company-board").hidden=!role;
  $("role-overview").hidden=Boolean(role);
  if(!role) return;
  $("companies-title").textContent=role.name;
  $("add-company").hidden=page()!=="research";
  const list=state.companies.filter(company=>company.roleId===role.id&&included(company,page()));
  const color=(palette[role.color]||palette.teal)[1];
  $("company-content").style=`--role:${color};--role-soft:color-mix(in srgb,${color} 5%,white);--role-strong:color-mix(in srgb,${color} 14%,white)`;
  $("company-content").classList.toggle("table-layout",page()==="research");
  $("company-content").innerHTML=page()==="research"?companyTable(role,list):zoneCard(role,list,"stretch",page())+zoneCard(role,list,"comfort",page());
  const table=$("company-content").querySelector(".research-company-table");
  if(table) enableCompanyTableResize(table,role.id);
}
function renderRolePrototypes(role) {
  $("role-prototypes").hidden=!role;
  if(!role) return;
  const catalog=skillCatalog();
  $("prototype-cards").innerHTML=Array.from({length:3},(_,index)=>{
    const plan=role.prototypes?.[index];
    const tags=prototypeSkillNames(plan).map(name=>`<span class="prototype-skill" title="${esc(name)}">${skillTag(name,catalog[name])}</span>`).join("");
    const name=plan?.identity||plan?.title||
      (plan&&(plan.years?.some(Boolean)||plan.strokes?.length||plan.questions||Object.keys(plan.scores||{}).length)?`原型 ${index+1}`:"");
    return `<div class="prototype-card prototype-tone" data-tone="${index}">${sketchCharacter(index,"prototype-figure")}
      <div class="prototype-card-fields"><button type="button" class="prototype-open" data-action="role-prototype" ${attr("id",role.id)} data-index="${index}" aria-haspopup="dialog" aria-label="${esc(name?`编辑原型 ${index+1} · ${name}`:`添加原型 ${index+1}`)}">
        ${name?`<span>${esc(name)}</span>`:icon("plus")}
      </button><div class="prototype-skills"><span>关键领域技能</span><button type="button" class="skill-cell" data-action="prototype-skills" ${attr("id",role.id)} data-index="${index}" aria-label="原型 ${index+1} · 选择技能标签">${tags||'<span class="skill-placeholder">选择技能标签</span>'}</button></div></div></div>`;
  }).join("");
}
function render() {
  const stage=page();
  let roleId="";
  try { roleId=decodeURIComponent(location.hash.slice(1).split("/")[1]||""); } catch { /* Invalid URL opens the overview. */ }
  selectedRoleId=stage!=="offers"&&state.roles.some(role=>role.id===roleId&&role.name)?roleId:"";
  selectedOfferId=stage==="offers"&&state.companies.some(company=>company.id===roleId&&company.status==="offer")?roleId:"";
  selectedTrackingGroup=stage==="tracking"&&Object.hasOwn(trackingGroups,roleId)?roleId:"";
  $("page-title").textContent=stages[stage];
  renderSidebar();
  const kpis=$("kpis");
  const previousPositions=Array.from(kpis.querySelectorAll(".ink-track"),track=>track.style.getPropertyValue("--position"));
  kpis.innerHTML=metricCards();
  const showKpis=stage==="research"&&!selectedRoleId;
  kpis.closest(".overview").hidden=!showKpis;
  if(showKpis&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    kpis.querySelectorAll(".ink-track").forEach((track,index)=>{
      const position=track.style.getPropertyValue("--position");
      if(previousPositions[index]&&position!==previousPositions[index]){
        track.querySelector(".ink-runner").animate([{left:previousPositions[index]},{left:position}],{duration:350,easing:"ease-out"});
      }
    });
  }
  document.querySelector('[data-action="settings"]').hidden=!showKpis;
  renderRolePrototypes(stage==="research"?state.roles.find(role=>role.id===selectedRoleId):null);
  $("skill-graph").hidden=stage!=="skills";
  $("landscape").hidden=stage!=="landscape";
  if(stage==="skills"||stage==="landscape"){
    $("role-overview").hidden=true;
    $("company-board").hidden=true;
    for(const id of ["salary","offers-board","tracking-home","tracking-detail"]) $(id).hidden=true;
    if(stage==="landscape"){
      renderLandscape();
      return;
    }
    const namedRoles=state.roles.filter(role=>role.name);
    renderSkillGraph(namedRoles.map(role=>({
      id:role.id,name:role.name,href:rolePath("research",role.id),
      skills:[...new Set([
        ...roleSkills(role).map(skill=>skill.name),
        ...state.companies.filter(company=>company.roleId===role.id).flatMap(company=>skillNames(company.interviewSkills))
      ])].filter(Boolean)
    })),skillCatalog());
    return;
  }
  const companies=state.companies.filter(c=>included(c,stage));
  $("salary").hidden=true;
  const left=cards.scrollLeft;
  cards.innerHTML=state.roles.map(role=>roleCard(role,companies.filter(c=>c.roleId===role.id),stage)).join("");
  cards.scrollLeft=left;
  renderCompanyBoard();
  renderTracking();
  renderOffers();
  paintSelects();
  updatePager();
}
function cardColumns() { return Number(getComputedStyle(cards).getPropertyValue("--columns")); }
function updatePager() {
  if(selectedRoleId||page()!=="research") return;
  const columns=cardColumns();
  $("pager").hidden=state.roles.length<=columns;
  $("previous").hidden=$("pager").hidden;
  $("next").hidden=$("pager").hidden;
  $("role-carousel").classList.toggle("no-paging",$("pager").hidden);
  if($("pager").hidden) return;
  const step=cards.children[1].offsetLeft-cards.children[0].offsetLeft;
  const start=Math.round(cards.scrollLeft/step)+1;
  $("card-range").value=`${start}–${Math.min(start+columns-1,state.roles.length)} / ${state.roles.length}`;
  $("previous").disabled=cards.scrollLeft<2;
  $("next").disabled=cards.scrollWidth-cards.clientWidth-cards.scrollLeft<2;
}
function moveCards(direction) {
  const step=cards.children[1].offsetLeft-cards.children[0].offsetLeft;
  cards.scrollBy({left:direction*step*cardColumns(),behavior:"smooth"});
}
function revealRole(id) {
  const card=Array.from(cards.children).find(node=>node.dataset.roleCard===id);
  if(card) cards.scrollLeft=card.offsetLeft-cards.firstElementChild.offsetLeft;
}
cards.addEventListener("scroll",updatePager,{passive:true});
new ResizeObserver(updatePager).observe(cards);
function field(label,name,value="",config={}) {
  const { full, required, type="text", items, min, max, step, hint, placeholder }=config;
  const attrs=`name="${name}" aria-label="${esc(label)}"${required?" required":""}${placeholder?` placeholder="${esc(placeholder)}"`:""}`;
  const control=items?`<select ${attrs}>${options(items,value)}</select>`:type==="textarea"?`<textarea ${attrs}>${esc(value)}</textarea>`:`<input ${attrs} type="${type}" value="${esc(value)}"${min!==undefined?` min="${min}"`:""}${max!==undefined?` max="${max}"`:""}${step?` step="${step}"`:""}>`;
  return `<label class="field${full?" full":""}">${label}${control}${hint?`<small>${hint}</small>`:""}</label>`;
}
function openEditor(title,content,save,extra="",label="保存") {
  dialog.classList.remove("large-editor","markdown-editor","skills-editor","offer-info-editor","assessment-editor","prototype-editor");
  editor.innerHTML=`<header class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${act("close","","close",'aria-label="关闭"',"icon-button")}</header><div class="fields">${content}</div><p id="editor-status" class="form-status" role="status"></p><footer class="dialog-footer">${extra}${act("close","取消",null)}<button class="button primary" type="submit">${label}</button></footer>`;
  submitEditor=save;
  paintSelects();
  if(!dialog.open) dialog.showModal();
  (editor.querySelector("input, textarea, select")||editor.querySelector("button")).focus();
}
function confirmEdit(title,description,save) {
  openEditor(title,`<p class="full confirm">${esc(description)}</p>`,save,"","确认");
}
editor.addEventListener("submit",event=>{
  event.preventDefault();
  const data=Object.fromEntries([...new FormData(editor)].map(([k,v])=>[k,v.trim()]));
  if([...editor.querySelectorAll("[required]")].some(node=>!node.value.trim())){
    notify("请填写必填项。");
    return;
  }
  if(submitEditor(data)) dialog.close();
});

function roleEditor(role,addCompanyToZone) {
  const extra=role?act("delete-role","删除卡片",null,attr("id",role.id),"button danger"):"";
  const defaultRole=role||emptyRole(state.roles);
  openEditor(role?.name?"编辑岗位卡片":"填写岗位意向",
    field("岗位意向","name",defaultRole.name,{required:true})+
    field("卡片颜色","color",defaultRole.color,{items:Object.fromEntries(Object.entries(palette).map(([key,[label]])=>[key,label]))})+
    field("匹配的 JD 名称","jd",defaultRole.jd.join("\n"),{type:"textarea",full:true,placeholder:"每行一个岗位名称"}),
    data=>{
      const entry={...defaultRole,id:defaultRole.id,name:data.name,color:data.color,jd:[...new Set(data.jd.split(/[\n、，,]+/).map(s=>s.trim()).filter(Boolean))]};
      const roles=role?state.roles.map(item=>item.id===entry.id?entry:item):[...state.roles,entry];
      if(!commit({...state,roles})) return false;
      revealRole(entry.id);
      if(addCompanyToZone) queueMicrotask(()=>companyEditor(null,entry.id,addCompanyToZone));
      return true;
    },extra);
}

function explorationEditor(role) {
  const value=role.exploration||{};
  const skills=value.skills||[];
  const rows=skills.map((skill,index)=>`<div class="skill-row">${field("技能名称","skill-name-"+index,skill.name)}${field("是否具备","skill-has-"+index,skill.has?"yes":"no",{items:{no:"无",yes:"有"}})}</div>`).join("");
  openEditor((role.name||"岗位")+" · 探索",
    field("技能要求","requirements",value.requirements,{full:true,type:"textarea"})+
    '<h3 class="full dialog-group">关键领域技能</h3>'+
    `<div class="full" id="skill-rows">${rows}</div>`+
    act("add-skill","添加技能",null,'class="full"')+
    field("我的优势 / 作品集","portfolio",value.portfolio,{full:true,type:"textarea"})+
    ["interest","ability","strength"].map(key=>[key,matches[key]]).map(([key,label])=>field(label+"（0–100）",key,value[key],{type:"number",min:0,max:100,step:1})).join(""),
    data=>{
      const skills=Array.from(editor.querySelectorAll(".skill-row")).map(row=>{
        const name=row.querySelector('[name^="skill-name-"]').value.trim();
        return {name,has:row.querySelector('select').value==="yes"};
      }).filter(skill=>skill.name);
      const exploration={...value,requirements:data.requirements,portfolio:data.portfolio,skills};
      for(const key of Object.keys(matches)){
        if(data[key]==="") delete exploration[key];
        else exploration[key]=Number(data[key]);
      }
      return commit({...state,roles:state.roles.map(item=>item.id===role.id?{...item,exploration}:item)});
    });
}

function editRolePrototype(role,index) {
  const saved=role.prototypes?.[index];
  const initial=rolePrototype.read(saved);
  openEditor("岗位原型设计",rolePrototype.markup(initial,index,esc),data=>{
    const plan={...saved,...rolePrototype.collect(editor,data)};
    let current=state;
    let snapshot;
    if(sharedMode){
      try {
        snapshot=sharedRequest("GET");
        current=prepareState(snapshot.state);
      } catch(error){notify(error.message);return false;}
    }
    const target=current.roles.find(item=>item.id===role.id);
    if(!target||JSON.stringify(target.prototypes?.[index]??null)!==JSON.stringify(saved??null)){
      notify("这张原型卡已在另一处更新。请先备份本次内容，再重新打开核对。");
      return false;
    }
    const prototypes=Array.from({length:3},(_,slot)=>slot===index?plan:target.prototypes?.[slot]??null);
    const companies=plan.identity?current.companies:current.companies.map(company=>
      company.roleId===role.id&&company.prototypeSlot===String(index)?{...company,prototypeSlot:""}:company);
    if(snapshot){
      acceptShared(snapshot);
      state=current;
    }
    const success=commit({...current,companies,roles:current.roles.map(item=>item.id===role.id?{...item,prototypes}:item)},"原型已保存");
    if(success) requestAnimationFrame(()=>$("prototype-cards").querySelector(`[data-index="${index}"]`)?.focus());
    return success;
  });
  dialog.classList.add("prototype-editor");
  rolePrototype.bind(editor,initial,text=>markdownHtml(text,null,true));
  const draft=()=>JSON.stringify(rolePrototype.collect(editor,Object.fromEntries(new FormData(editor))));
  const initialDraft=draft();
  const protectDraft=event=>{
    if(!dialog.open||!dialog.classList.contains("prototype-editor")||draft()===initialDraft) return;
    event.preventDefault();
    event.returnValue="";
  };
  window.addEventListener("beforeunload",protectDraft);
  dialog.addEventListener("close",()=>window.removeEventListener("beforeunload",protectDraft),{once:true});
}

function companyEditor(c,roleId,zoneId) {
  const role=state.roles.find(item=>item.id===(c?.roleId||roleId))||state.roles.find(item=>item.name)||state.roles[0];
  if(!role?.name) return roleEditor(role,zoneId||"stretch");

  const directions=Object.fromEntries(state.roles.filter(item=>item.name).map(item=>[item.id,item.name]));
  const extra=c?act("delete-company","删除公司",null,attr("id",c.id),"button danger"):"";
  openEditor(c?"编辑公司":"添加公司",
    field("公司名称","name",c?.name,{required:true})+
    field("招聘岗位","job",c?.job)+
    field("岗位意向","roleId",role.id,{items:directions})+
    field("难度区域","zone",c?.zone||zoneId||"stretch",{items:zones})+
    field("状态","status",c?.status||"watch",{items:statuses})+
    field("重点关注","attention",c?.attention?"yes":"no",{items:{no:"否",yes:"是"}})+
    field("招聘页面","jobUrl",c?.jobUrl,{type:"url"})+
    (safeUrl(c?.jobUrl)?`<a class="full source-link" target="_blank" rel="noopener noreferrer" href="${esc(c.jobUrl)}">打开招聘页面 ↗</a>`:"")+
    field("公司简介","info",c?.info,{type:"textarea",full:true}),
    data=>{
      const entry={...data,attention:data.attention==="yes",id:c?.id||crypto.randomUUID(),milestones:{...c?.milestones,...reached(data.status)}};
      const saved=c?patchCompany(c.id,entry):commit({...state,companies:[...state.companies,entry]},"已添加公司");
      if(saved) revealRole(entry.roleId);
      return saved;
    },extra);
}
function reviewEditor(c) {
  openEditor(c.name+" · 简历与复盘",
    field("投递使用的简历版本","resume",c.resume,{full:true,placeholder:"例如 增长版 v2"})+
    field("深度复盘","review",c.review,{type:"textarea",full:true,placeholder:"记录面试问题、反馈和下一次的调整。"}),
    data=>patchCompany(c.id,data));
}
function today() {
  return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
}

let todoMonth = "";
let todoDate = "";
const todoDialog = $("todo-dialog");
const todoNote = $("todo-note");

function todoItems(date) {
  return state.todos?.[date] || [];
}
function todoCalendar() {
  const [year,month]=todoMonth.split("-").map(Number);
  const leading=(new Date(Date.UTC(year,month-1,1)).getUTCDay()+6)%7;
  const length=new Date(Date.UTC(year,month,0)).getUTCDate();
  const current=today();
  const days=Array.from({length},(_,index)=>{
    const day=index+1;
    const date=`${todoMonth}-${String(day).padStart(2,"0")}`;
    const count=todoItems(date).length;
    return `<button type="button" class="todo-day${count?" has-items":""}" data-todo-date="${date}" aria-label="${date}${count?`，${count} 项待办`:""}"${date===current?' aria-current="date"':""}>${day}</button>`;
  }).join("");
  return `<div class="todo-month"><button type="button" data-todo-step="-1" aria-label="上个月">‹</button><strong>${year} 年 ${month} 月</strong><button type="button" data-todo-step="1" aria-label="下个月">›</button></div><div class="todo-grid">${["一","二","三","四","五","六","日"].map(day=>`<span>${day}</span>`).join("")}${"<i></i>".repeat(leading)}${days}</div>`;
}
function renderTodo() {
  const items=todoItems(todoDate);
  const rows=items.map((item,index)=>`<li><input type="checkbox" data-todo-check="${index}" aria-label="完成 ${esc(item.text)}"${item.done?" checked":""}><input class="todo-text" data-todo-text="${index}" aria-label="待办 ${index+1}" value="${esc(item.text)}"><button type="button" data-todo-delete="${index}" aria-label="删除待办 ${index+1}">×</button></li>`).join("");
  todoNote.innerHTML=`<header class="todo-note-heading">${todoDate?'<button type="button" data-todo-back>‹ 月历</button>':""}<h2 id="todo-title">${todoDate||"to do list"}</h2><button type="button" data-todo-close aria-label="关闭待办">×</button></header>${todoDate?`<ul class="todo-items">${rows}</ul><form class="todo-add"><input name="task" aria-label="新待办" placeholder="写一条待办" required><button type="submit">添加</button></form>`:todoCalendar()}`;
}
function saveTodo(items) {
  const todos={...state.todos};
  if(items.length) todos[todoDate]=items;
  else delete todos[todoDate];
  const saved=commit({...state,todos},"待办已保存",false);
  $("todo-feedback").textContent=saved?"":"保存失败，请检查浏览器存储空间。";
  return saved;
}
$("open-todo").addEventListener("click",()=>{
  todoMonth=today().slice(0,7);
  todoDate="";
  $("todo-feedback").textContent="";
  renderTodo();
  todoDialog.showModal();
});
todoNote.addEventListener("click",event=>{
  const button=event.target.closest("button");
  if(!button) return;
  if(button.hasAttribute("data-todo-close")) return todoDialog.close();
  if(button.dataset.todoStep){
    const [year,month]=todoMonth.split("-").map(Number);
    todoMonth=new Date(Date.UTC(year,month-1+Number(button.dataset.todoStep),1)).toISOString().slice(0,7);
    renderTodo();
    todoNote.querySelector(`[data-todo-step="${button.dataset.todoStep}"]`).focus();
  }else if(button.dataset.todoDate){
    todoDate=button.dataset.todoDate;
    renderTodo();
    todoNote.querySelector('[name="task"]').focus();
  }else if(button.hasAttribute("data-todo-back")){
    const date=todoDate;
    todoDate="";
    renderTodo();
    todoNote.querySelector(`[data-todo-date="${date}"]`)?.focus();
  }else if(button.dataset.todoDelete!==undefined){
    if(saveTodo(todoItems(todoDate).filter((_,i)=>i!==Number(button.dataset.todoDelete)))){
      renderTodo();
      todoNote.querySelector('[name="task"]').focus();
    }
  }
});
todoNote.addEventListener("submit",event=>{
  event.preventDefault();
  const text=event.target.elements.task.value.trim();
  if(text&&saveTodo([...todoItems(todoDate),{text,done:false}])){
    renderTodo();
    todoNote.querySelector('[name="task"]').focus();
  }
});
function updateTodoItem(event){
  const input=event.target;
  const index=Number(input.dataset.todoText??input.dataset.todoCheck);
  const items=todoItems(todoDate);
  const item=items[index];
  if(!item) return;
  const text=input.type==="checkbox"?item.text:input.value.trim()||item.text;
  const done=input.type==="checkbox"?input.checked:item.done;
  if(event.type==="change"&&input.type!=="checkbox") input.value=text;
  if(text===item.text&&done===item.done) return;
  if(saveTodo(items.map((entry,i)=>i===index?{text,done}:entry))){
    const checkbox=input.closest("li").querySelector("[data-todo-check]");
    checkbox.setAttribute("aria-label",`完成 ${text}`);
  }else if(input.type==="checkbox") input.checked=item.done;
}
todoNote.addEventListener("change",updateTodoItem);
todoNote.addEventListener("input",event=>{
  if(event.target.dataset.todoText!==undefined) updateTodoItem(event);
});
function versionEditor(c,versionId) {
  const versions=c.versions||[];
  const previous=versions.find(v=>v.id===versionId);
  const extra=previous?act("delete-version","删除版本",null,`${attr("id",c.id)} ${attr("version",previous.id)}`,"button danger"):"";
  openEditor(previous?"编辑简历版本":"添加简历版本",
    field("版本名称","name",previous?.name,{required:true})+
    field("修改日期","date",previous?.date||today(),{type:"date",required:true})+
    field("这一版改了什么","note",previous?.note,{type:"textarea",required:true,full:true}),
    data=>{
      const v={...data,id:previous?.id||crypto.randomUUID()};
      return patchCompany(c.id,{versions:previous?versions.map(item=>item.id===v.id?v:item):[...versions,v]});
    },extra);
}
const offerDimensions={interest:"兴趣度",hobby:"爱好度",strength:"擅长度"};
const assessmentItems={interest:"工作内容与兴趣的匹配度",growth:"专业能力成长空间",leader:"直属领导的专业能力",team:"团队学习与协作氛围",practice:"真实项目的实践机会",autonomy:"工作自主权",international:"国际化与英语使用环境",compensation:"薪资与福利",culture:"组织文化与管理方式"};
function assessmentScore(values={}) {
  const scores=Object.keys(assessmentItems).map(key=>Number(values[key]));
  const completed=scores.filter(value=>Number.isInteger(value)&&value>=1&&value<=5).length;
  return {completed,score:completed===scores.length?Math.round(scores.reduce((sum,value)=>sum+value,0)/(scores.length*5)*100):null};
}
function offerStarsValue(offer,key) {
  if(Number.isInteger(offer.ratings?.[key])) return Math.max(0,Math.min(5,offer.ratings[key]));
  return key!=="hobby"&&Number.isFinite(offer[key])?Math.max(0,Math.min(5,Math.round(offer[key]/20))):0;
}
function offerStars(company,key) {
  const value=offerStarsValue(company.offer||{},key);
  return `<fieldset class="offer-stars" data-star-group="${key}"><legend>${offerDimensions[key]}</legend><div class="star-options">${[1,2,3,4,5].map(star=>`<label class="star-choice" data-filled="${star<=value}"><input type="radio" name="star-${esc(company.id)}-${key}" value="${star}" data-offer-rating="${key}" data-id="${esc(company.id)}" aria-label="${esc(company.name)} · ${offerDimensions[key]} ${star} 级"${star===value?" checked":""}><span class="rating-check" aria-hidden="true">√</span></label>`).join("")}</div><output aria-live="polite">${value?value+"/5":"未评"}</output><button type="button" class="star-clear" data-action="clear-stars" data-id="${esc(company.id)}" data-dimension="${key}" aria-label="清除${esc(company.name)} · ${offerDimensions[key]}">清除</button></fieldset>`;
}
function offerComparisonCard(company) {
  const offer=company.offer||{};
  const role=state.roles.find(role=>role.id===company.roleId);
  const color=(palette[role?.color]||palette.teal)[1];
  const score=assessmentScore(offer.assessment);
  const fields=[["地点",offer.address],["月薪",Number.isFinite(offer.salary)?`¥${money(offer.salary)}`:""],["入职",offer.start]];
  return `<article class="offer-column" data-offer-card="${esc(company.id)}" style="--offer-color:${color}"><button type="button" class="offer-info-card" data-action="offer" data-id="${esc(company.id)}" aria-label="${esc(company.name)} · 公司信息卡"><span class="offer-role">${esc(role?.name||"未设置岗位倾向")}</span><h2>${esc(company.name)}</h2><p class="offer-job">${esc(company.job||"未填写岗位")}</p><dl>${fields.map(([label,value])=>`<div><dt>${label}</dt><dd>${esc(value||"—")}</dd></div>`).join("")}</dl><p class="offer-benefits">${esc(offer.benefits||company.info||"")}</p></button><div class="offer-match-card"><button type="button" class="assessment-open" data-action="assessment" data-id="${esc(company.id)}" aria-label="${esc(company.name)} · 综合匹配度"><span>综合匹配度</span><strong>${score.score===null?(score.completed?score.completed+"/9 项":"待评估"):score.score+'<small> / 100</small>'}</strong></button>${Object.keys(offerDimensions).map(key=>offerStars(company,key)).join("")}</div></article>`;
}
function renderOffers() {
  const board=$("offers-board");
  board.hidden=page()!=="offers";
  if(board.hidden)return;
  $("role-overview").hidden=true;$("company-board").hidden=true;
  const companies=state.companies.filter(company=>company.status==="offer");
  const values=companies.map(company=>company.offer?.salary).filter(Number.isFinite);
  const dates=companies.map(company=>company.offer?.start).filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date||"")).sort();
  const locations=[...new Set(companies.map(company=>company.offer?.address?.trim()).filter(Boolean))];
  const summary=[["location","地点",locations.join(" · "),"text"],["earliest","入职最早时间",dates[0]||"","date"],["latest","入职最晚时间",dates.at(-1)||"","date"],["average","平均月薪",values.length?Number((values.reduce((sum,value)=>sum+value,0)/values.length).toFixed(2)):"","number"],["highest","最高月薪",values.length?Math.max(...values):"","number"],["lowest","最低月薪",values.length?Math.min(...values):"","number"]];
  const left=$("offer-cards")?.scrollLeft||0;
  board.innerHTML=`<div class="offer-summary-heading"><h2 class="offer-summary-title">基本信息</h2>${act("reset-offer-summary","恢复自动汇总",null,"","summary-reset")}</div><div class="offer-summary">${summary.map(([key,label,value,type])=>`<label>${label}<input type="${type}" data-offer-summary="${key}" aria-label="基本信息 · ${label}" value="${esc(state.offerSummary?.[key]??value)}" placeholder="${type==="number"?"填写金额":"填写"+label}"${type==="number"?' min="0" step="0.01"':""}></label>`).join("")}</div>${companies.length?`<div class="offer-carousel">${act("offer-prev","","prev",'aria-label="上一组公司"',"icon-button offer-page")}<div id="offer-cards" class="offer-cards" aria-label="公司比较卡片" tabindex="0">${companies.map(offerComparisonCard).join("")}</div>${act("offer-next","","next",'aria-label="下一组公司"',"icon-button offer-page")}</div>`:'<div class="offers-empty">暂无 Offer</div>'}`;
  if($("offer-cards")){
    $("offer-cards").scrollLeft=left;
    $("offer-cards").addEventListener("scroll",updateOfferPager,{passive:true});
    updateOfferPager();
  }
}
function updateOfferPager(){
  const list=$("offer-cards");if(!list)return;
  const columns=Number(getComputedStyle(list).getPropertyValue("--offer-columns"));
  const showPaging=list.children.length>columns;
  const previous=document.querySelector('[data-action="offer-prev"]');
  const next=document.querySelector('[data-action="offer-next"]');
  list.parentElement.classList.toggle("no-paging",!showPaging);
  previous.hidden=next.hidden=!showPaging;
  previous.disabled=list.scrollLeft<2;
  next.disabled=list.scrollWidth-list.clientWidth-list.scrollLeft<2;
}
function moveOffers(direction){
  const list=$("offer-cards");if(!list)return;
  list.scrollBy({left:direction*(list.clientWidth+16),behavior:"smooth"});
}
function saveOfferRating(company,key,value,group){
  if(!company||!Object.hasOwn(offerDimensions,key))return;
  const offer=company.offer||{};
  if(!patchCompany(company.id,{offer:{...offer,ratings:{...offer.ratings,[key]:value}}},"已保存",false))return;
  group.querySelectorAll(".star-choice").forEach(label=>{
    const radio=label.querySelector("input");radio.checked=Number(radio.value)===value;
    label.dataset.filled=String(Number(radio.value)<=value);
  });
  group.querySelector("output").textContent=value?value+"/5":"未评";
}
function offerEditor(c) {
  const offer=c.offer||{};
  openEditor(c.name+" · 公司信息卡",
    field("公司名称","name",c.name,{required:true})+field("岗位名称","job",c.job)+
    field("地点","address",offer.address)+field("公司规模","scale",offer.scale)+
    field("固定月薪（人民币）","salary",offer.salary,{type:"number",min:0,step:"0.01"})+field("入职时间","start",offer.start,{type:"date"})+
    field("团队人数","teamSize",offer.teamSize,{type:"number",min:0,step:1})+field("公司基本信息","info",c.info)+
    field("福利与奖金","benefits",offer.benefits,{type:"textarea",full:true})+
    field("补充信息","extra",offer.extra,{type:"textarea",full:true}),
    data=>{
      const {name,job,info,...next}=data;
      if(next.salary!=="")next.salary=Number(next.salary);
      const current=state.companies.find(company=>company.id===c.id);
      if(!current)return false;
      const updated={...current.offer,...next};
      if(next.salary==="")delete updated.salary;
      return patchCompany(c.id,{name,job,info,offer:updated});
    });
  dialog.classList.add("large-editor","offer-info-editor");
}
function assessmentEditor(company){
  const values=company.offer?.assessment||{};
  openEditor(company.name+" · 岗位匹配度评估卡",`<div class="full assessment-summary"><span>九项等权 · 满分 100</span><output id="assessment-total" aria-live="polite"></output></div>${Object.entries(assessmentItems).map(([key,label])=>`<fieldset class="full assessment-item"><legend>${label}<output data-assessment-value="${key}">${values[key]||"待评估"}</output></legend><div class="assessment-options">${[1,2,3,4,5].map(value=>`<label><input type="radio" name="assessment-${key}" value="${value}" aria-label="${label} ${value} 分"${Number(values[key])===value?" checked":""}><span>${value}</span></label>`).join("")}</div></fieldset>`).join("")}`,
    ()=>{
      const assessment=readAssessmentForm();
      const current=state.companies.find(item=>item.id===company.id);
      return current?patchCompany(company.id,{offer:{...current.offer,assessment}}):false;
    },act("reset-assessment","清空评分",null));
  dialog.classList.add("large-editor","assessment-editor");
  updateAssessment();
}
function readAssessmentForm(){
  return Object.fromEntries(Object.keys(assessmentItems).map(key=>[key,Number(editor.querySelector(`[name="assessment-${key}"]:checked`)?.value)]).filter(([,value])=>value>=1&&value<=5));
}
function updateAssessment(){
  const values=readAssessmentForm(),score=assessmentScore(values);
  $("assessment-total").textContent=score.score===null?`已评 ${score.completed}/9 项`:`${score.score} / 100`;
  editor.querySelectorAll("[data-assessment-value]").forEach(output=>output.textContent=values[output.dataset.assessmentValue]||"待评估");
}
window.addEventListener("resize",updateOfferPager);

function settings(focusIndex) {
  const content=state.kpis.map((metric,i)=>`<fieldset class="full metric-editor" data-kpi="${i}"><legend>指标 ${i+1}</legend>${
    field("指标名称","name"+i,metric?.name)+
    field("计算方式","rule"+i,metric?.rule||"manual",{items:rules})+
    field("目标值","goal"+i,metric?.goal,{type:"number",min:0,step:"any"})+
    field("达成值（手动）","value"+i,metric?.value??0,{type:"number",min:0,step:"any"})+
    `<label class="field kpi-automatic" hidden>达成值（自动）<output aria-label="达成值（自动）"></output></label>`
  }</fieldset>`).join("");
  openEditor("编辑 KPI",content,data=>{
    const kpis=state.kpis.map((_,i)=>data["name"+i]?{
      name:data["name"+i],rule:data["rule"+i],goal:Number(data["goal"+i]),value:Number(data["value"+i]??state.kpis[i]?.value??0)
    }:null);
    return commit({...state,kpis},"KPI 已保存");
  });
  syncKpiFields();
  if(focusIndex!==undefined) editor.elements.namedItem("name"+focusIndex).focus();
}
function syncKpiFields() {
  for(const group of editor.querySelectorAll("[data-kpi]")){
    const i=group.dataset.kpi;
    const {name,rule,goal,value}=Object.fromEntries(
      ["name","rule","goal","value"].map(field=>[field,editor.elements.namedItem(field+i)])
    );
    const configured=Boolean(name.value.trim());
    goal.required=configured;
    goal.setCustomValidity(configured&&goal.value!==""&&Number(goal.value)<=0?"目标值必须大于 0。":"");
    const automatic=rule.value!=="manual";
    value.disabled=automatic;
    value.closest("label").hidden=automatic;
    const result=group.querySelector(".kpi-automatic");
    result.hidden=!automatic;
    if(automatic) result.querySelector("output").value=money(metricValue({rule:rule.value}));
  }
}
editor.addEventListener("input",syncKpiFields);
editor.addEventListener("change",syncKpiFields);

document.addEventListener("click",event=>{

  const button=event.target.closest("[data-action]");
  if(!button) return;
  const {action,id,role,zone,version,index}=button.dataset;
  const company=state.companies.find(c=>c.id===id);
  const direction=state.roles.find(r=>r.id===id);
  switch(action){
    case "close": dialog.close(); break;
    case "add-skill": {
      const index=editor.querySelectorAll(".skill-row").length;
      $("skill-rows").insertAdjacentHTML("beforeend",`<div class="skill-row">${field("技能名称","skill-name-"+index)}${field("是否具备","skill-has-"+index,"no",{items:{no:"无",yes:"有"}})}</div>`);
      editor.elements.namedItem("skill-name-"+index).focus();
      break;
    }
    case "settings": settings(index); break;
    case "offer-prev": moveOffers(-1); break;
    case "reset-offer-summary": commit({...state,offerSummary:{}},"已恢复自动汇总"); break;
    case "offer-next": moveOffers(1); break;
    case "offer-link":
      event.preventDefault();
      if(company?.status==="offer"){
        location.hash=rolePath("offers",id);
        offerEditor(company);
      }
      break;
    case "assessment": assessmentEditor(company); break;
    case "reset-assessment":
      editor.querySelectorAll('.assessment-item input').forEach(input=>input.checked=false);
      updateAssessment();
      break;
    case "clear-stars": saveOfferRating(company,button.dataset.dimension,0,button.closest(".offer-stars")); break;
    case "choose-skills": skillEditor(company); break;
    case "role-skills": skillEditor(null,direction); break;
    case "prototype-skills": if(direction) skillEditor(null,direction,Number(index)); break;
    case "create-tag": createSkillTag(); break;
    case "deep-review": deepReviewEditor(company); break;
    case "markdown-format": formatMarkdown(button.dataset.format); break;
    case "interview-note": interviewNoteEditor(company,button.dataset.note); break;
    case "focus-company": setCompanyAttention(button,true); break;
    case "open-date": openDate(company); break;
    case "close-date": $("date-dialog").close(); break;
    case "calendar-month": {
      const [year,month]=calendarMonth.split("-").map(Number);
      calendarMonth=new Date(Date.UTC(year,month-1+Number(button.dataset.step),1)).toISOString().slice(0,7);
      renderCalendar();
      break;
    }
    case "pick-date":
      if(patchCompany(calendarCompanyId,{plannedApplicationDate:button.dataset.date})){
        $("date-dialog").close();
        $("application-date-"+calendarCompanyId)?.focus();
      }
      break;
    case "application-details":
      $("application-dialog").showModal();
      renderApplicationProgress(true);
      break;
    case "close-application-details": $("application-dialog").close(); break;
    case "refresh-tracking": refreshSavedState(); break;
    case "toggle-section": {
      const stage=button.dataset.stage;
      if(expandedStages.has(stage)) expandedStages.delete(stage);
      else expandedStages.add(stage);
      renderSidebar();
      break;
    }
    case "toggle-company": {
      if(expandedCompanies.has(id)) expandedCompanies.delete(id);
      else expandedCompanies.add(id);
      const expanded=expandedCompanies.has(id);
      $("company-details-"+id).hidden=!expanded;
      button.setAttribute("aria-expanded",String(expanded));
      button.setAttribute("aria-label",(expanded?"收起":"展开")+company.name+"详情");
      break;
    }
    case "previous": moveCards(-1); break;
    case "next": moveCards(1); break;
    case "open-companies":
      if(!direction.name){roleEditor(direction);break;}
      location.hash=rolePath(page(),id);
      break;
    case "close-companies": location.hash=rolePath(page()); break;
    case "exploration": explorationEditor(direction); break;
    case "role-prototype": if(direction) editRolePrototype(direction,Number(index)); break;
    case "new-role": roleEditor(); break;
    case "role": roleEditor(direction); break;
    case "add-main": companyEditor(null,selectedRoleId); break;
    case "add-company": companyEditor(null,role,zone); break;
    case "company": companyEditor(company); break;
    case "review": reviewEditor(company); break;
    case "version": versionEditor(company,version); break;
    case "offer": offerEditor(company); break;
    case "delete-company":
      confirmEdit("删除公司",`将删除「${company.name}」及其简历、复盘和 Offer 记录。`,()=>commit({...state,companies:state.companies.filter(c=>c.id!==id)},"已删除公司"));
      break;
    case "delete-role":
      if(state.companies.some(c=>c.roleId===id)){
        notify("请先移动或删除这张卡片里的公司。");
        break;
      }
      confirmEdit("删除岗位卡片",direction.name?`将删除「${direction.name}」卡片。`:"将删除这张空白卡片。",()=>commit({...state,roles:state.roles.filter(r=>r.id!==id)},"已删除卡片"));
      break;
    case "delete-version":
      confirmEdit("删除简历版本","将删除这条简历修改记录。",()=>patchCompany(id,{versions:company.versions.filter(v=>v.id!==version)}));
      break;
  }
});
function saveCompanyField(input,completed=false) {
  const id=input.dataset.companyId;
  const name=input.dataset.companyField;
  const current=state.companies.find(company=>company.id===id);
  const value=input.value;
  if(name==="name"&&!value.trim()){
    if(completed){input.value=current.name;notify("公司名称不能为空。");}
    return;
  }
  if(value===(current[name]||"")) return;
  if(!patchCompany(id,{[name]:value},"已保存",false)){
    input.setAttribute("aria-invalid","true");
    return;
  }
  input.removeAttribute("aria-invalid");
  if(name==="name"){
    const row=input.closest("tr");
    const details=$("company-details-"+id);
    [...row.querySelectorAll("[aria-label]"),...details.querySelectorAll("[aria-label]")].forEach(control=>{
      control.setAttribute("aria-label",control.getAttribute("aria-label").replace(current.name,value));
    });
  }
  if(name==="interviewResult"){
    const [background,color]=reviewColors[value]||reviewColors.pending;
    input.style.backgroundColor=background;input.style.color=color;
  }
  if(name==="jobUrl"||name==="applicationLink"||name==="recordingLink"){
    const label=name==="jobUrl"?input.closest("label"):input.closest(".application-link-cell");
    label.querySelector("a")?.remove();
    const url=safeUrl(value);
    if(url) label.insertAdjacentHTML("beforeend",`<a class="source-link" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${name==="jobUrl"?"打开招聘页面":"打开"}</a>`);
  }
}
document.addEventListener("input",event=>{
  if(event.target.dataset.offerSummary){
    const input=event.target;
    if(!input.validity.valid){input.setAttribute("aria-invalid","true");return;}
    input.removeAttribute("aria-invalid");
    commit({...state,offerSummary:{...state.offerSummary,[input.dataset.offerSummary]:input.value}},"已保存",false);
  }
  if(event.target.dataset.companyField) saveCompanyField(event.target);
});
document.addEventListener("change",event=>{
  const input=event.target;
  if(input.dataset.offerRating){
    const company=state.companies.find(item=>item.id===input.dataset.id);
    saveOfferRating(company,input.dataset.offerRating,Number(input.value),input.closest(".offer-stars"));
    return;
  }
  if(input.name?.startsWith("assessment-")){updateAssessment();return;}
  if(input.tagName==="SELECT") paintSelects();
  if(input.dataset.companyField){
    saveCompanyField(input,true);
    return;
  }
  if(input.dataset.companyZone){
    const company=state.companies.find(company=>company.id===input.dataset.companyZone);
    if(!patchCompany(company.id,{zone:input.value})) input.value=company.zone;
    return;
  }
  if(input.dataset.companyPrototype){
    const company=state.companies.find(item=>item.id===input.dataset.companyPrototype);
    if(!company) return;
    if(!patchCompany(company.id,{prototypeSlot:input.value},"已保存",false)) input.value=input.dataset.tone;
    input.dataset.tone=input.value;
    input.title=input.selectedOptions[0].text;
    return;
  }
  const skillRole=event.target.dataset.skillRole;
  if(skillRole){
    const role=state.roles.find(role=>role.id===skillRole);
    const name=event.target.dataset.skillName;
    const skills=role.exploration?.skills||[];
    const has=event.target.checked;
    const exploration={...role.exploration,...(skills.some(skill=>skill.name===name)
      ?{skills:skills.map(skill=>skill.name===name?{...skill,has}:skill)}
      :{prototypeSkillHas:{...role.exploration?.prototypeSkillHas,[name]:has}})};
    if(!commit({...state,roles:state.roles.map(item=>item.id===role.id?{...role,exploration}:item)})) event.target.checked=!event.target.checked;
    return;
  }
  const id=event.target.dataset.status;
  if(!id) return;
  const company=state.companies.find(c=>c.id===id);
  const status=event.target.value;
  const message=status==="offer"?"已进入匹配选择":included({status},"tracking")?"已更新跟踪复盘":"已更新状态";
  if(!patchCompany(id,{status,milestones:{...company.milestones,...reached(status)}},message)) event.target.value=company.status;
});
window.addEventListener("hashchange",()=>{
  expandedStages.add(page());
  render();
  window.scrollTo(0,0);
});
expandedStages.add(page());
render();
