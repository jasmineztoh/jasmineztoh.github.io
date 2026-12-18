"use strict";

const landscapeViews = {overview:"总览", inbox:"变化", companies:"企业", jobs:"岗位", sources:"信源", update:"更新"};
const landscapeJobStates = ["正在招聘","待核验","招聘结束","访问受限","资格不符"];
const landscapeCompanyStates = ["待研究","观察","目标","核心关注","归档"];
const landscapeFilters = {companies:{},jobs:{},sources:{}};
let landscapeData;
let landscapePanel;
let landscapeRequestNumber = 0;

function landscapeRoute() {
  const [,segment,param] = location.hash.slice(1).split("/");
  return [Object.hasOwn(landscapeViews,segment)?segment:"overview",param||""];
}

function researchLink(view,id,label) {
  return '<a href="#landscape/'+view+'/'+encodeURIComponent(id)+'">'+esc(label)+'</a>';
}

function landscapeLink(url, label) {
  const href = safeUrl(url);
  return href ? '<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>' : "";
}

function landscapeFields(fields) {
  return '<dl class="landscape-fields">'+fields.filter(([,v])=>v!==undefined&&v!==null&&v!==""&&v!=="N/A").map(([k,v])=>
    '<div><dt>'+esc(k)+'</dt><dd>'+esc(String(v))+'</dd></div>').join("")+'</dl>';
}

function landscapeOptions(options, selected="") {
  return options.map(x=>'<option value="'+esc(x)+'"'+(x===selected?" selected":"")+'>'+esc(x)+'</option>').join("");
}

function landscapeSelect(key, label, options, filters) {
  return '<label>'+esc(label)+'<select data-filter="'+key+'"><option value="">全部</option>'+
    landscapeOptions(options,filters[key])+'</select></label>';
}

function landscapeRating(target) {
  const rating=target?.rating;
  return rating ? {...rating,label:rating.maturity} : {score:null,coverage:null,label:"未评分"};
}

function landscapeOverview(data) {
  const {companies, targets, jobs, coverage, actions} = data;
  const totals = new Map();
  for (const {sector, master_count, target_count} of coverage) {
    const count = totals.get(sector) || {master:0,target:0};
    count.master += Number(master_count);
    count.target += Number(target_count);
    totals.set(sector,count);
  }
  const max = Math.max(1,...Array.from(totals.values(), x=>x.master));
  const stats = [[companies.length,"企业与团队","companies"],[targets.length,"目标企业（含核心）","companies/target"],
    [targets.filter(x=>x.focus==="核心关注").length,"核心关注","companies/focus"],[jobs.length,"岗位观察","jobs"]];
  const bars = [...totals.entries()].sort((a,b)=>b[1].target-a[1].target || b[1].master-a[1].master).map(([sector,count])=>
    '<li><span>'+esc(sector)+'</span><span class="landscape-bar" aria-hidden="true"><i style="width:'+count.master/max*100+'%"></i><b style="width:'+count.target/max*100+'%"></b></span><span title="目标 / 收录">'+count.target+' / '+count.master+'</span></li>').join("");
  return '<div class="landscape-stats">'+stats.map(([value,label,route])=>'<a href="#landscape/'+route+'"><strong>'+value+'</strong><span>'+label+'</span></a>').join("")+'</div>'+
    '<div class="landscape-overview"><section class="landscape-panel landscape-actions"><h2>研究行动</h2>'+markdownHtml(actions)+
    '<p>'+researchLink("inbox",data.today,"查看当天变化")+'</p></section>'+
    '<section class="landscape-panel"><h2>赛道覆盖</h2><p class="landscape-muted">目标 / 收录</p><ul class="landscape-bars">'+bars+'</ul></section></div>';
}

function landscapeFacts(facts=[]) {
  if (!facts.length) return "";
  return '<details><summary>事实与评分证据（'+facts.length+'）</summary><ul>'+
    facts.map(f=>'<li>'+esc(f.field)+' · '+esc(f.claim)+' · '+esc(f.checked_at)+' '+landscapeLink(f.url,f.source_id)+'</li>').join("")+'</ul></details>';
}

function landscapeSourceBadge(label, priority=false) {
  return label ? '<span class="landscape-source-badge'+(priority?' landscape-source-priority':'')+'">'+esc(label)+'</span>' : "";
}

function landscapeCompany(c, data, opened) {
  const sources = [...new Set(String(c.source_ids||"").split(","))].map(id=>data.sourceIndex[id.trim()])
    .filter(s=>s?.reference_weight==="重点参考" && s.company_badge);
  const badges = [...new Set(sources.map(s=>s.company_badge))].map(label=>landscapeSourceBadge(label,true)).join("");
  const sourceLinks = sources.map(s=>researchLink("sources",s.source_id,s.name)).join("");
  const rating = landscapeRating(data.targetIndex[c.company_id]);
  const evidence = [...new Set(String(c.evidence_urls||"").split(" | "))].map((url,i)=>landscapeLink(url,"证据 "+(i+1)));
  const jobCount = data.jobs.filter(j=>j.company_id===c.company_id).length;
  const existing = data.applications.filter(a=>a.company_id===c.company_id);
  const available = data.applications.filter(a=>!a.company_id);
  return '<details class="landscape-entry"'+(opened?' open':'')+'><summary><span><strong>'+esc(c.company_name)+'</strong>'+badges+'<small>'+esc(c.primary_sector||"")+' · '+esc(c.company_type||"")+'</small></span><span class="landscape-tag">'+esc(c.lifecycle)+'</span></summary>'+
    '<div class="landscape-detail"><p>'+esc(c.business||"")+'</p>'+
    landscapeFields([["企业 ID",c.company_id],["深圳线索",c.shenzhen_evidence],["主品牌",c.brand],["方向",c.directions],
      ["企业评分",Number.isFinite(rating.score)?rating.score.toFixed(2)+" / 5":""],
      ["证据覆盖",Number.isFinite(rating.coverage)?rating.coverage+"%":""],["评级成熟度",rating.label],
      ["独立来源组",c.independent_sources],["核验日期",c.checked_at],["核心锁定",c.core_locked?"仅由用户确认调整":""]])+
    (sourceLinks?'<div class="landscape-links landscape-authority-links"><strong>重点信源</strong>'+sourceLinks+'</div>':"")+
    landscapeFacts([...(c.facts??[]),...(data.targetIndex[c.company_id]?.facts??[])])+
    '<form class="landscape-form" data-research-action="company" data-id="'+esc(c.company_id)+'"><label>企业状态 <select name="lifecycle">'+landscapeOptions(landscapeCompanyStates,c.lifecycle)+'</select></label><button class="button">保存状态</button></form>'+
    (existing.length?'<ul class="landscape-compact">'+existing.map(a=>'<li>'+esc(a.name)+(a.job?' · '+esc(a.job):'')+(a.roleId?' <a href="#research/'+encodeURIComponent(a.roleId)+'">看原记录</a>':'')+' <button type="button" class="button" data-unlink="'+esc(a.id)+'" data-id="'+esc(c.company_id)+'">解除关联</button></li>').join("")+'</ul>':"")+
    (available.length?'<form class="landscape-form" data-research-action="link" data-id="'+esc(c.company_id)+'"><label>已有投递记录 <select name="applicationId" required><option value="">选择记录</option>'+
      available.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name+(a.job?' · '+a.job:''))+'</option>').join("")+'</select></label><button class="button">关联记录</button></form>':"")+
    (data.briefs[c.company_id]?'<div class="landscape-brief">'+markdownHtml(data.briefs[c.company_id])+'</div>':"")+
    '<div class="landscape-links">'+[landscapeLink(c.website,"官网"),landscapeLink(c.careers_url,"招聘入口"),...evidence,
      jobCount?researchLink("jobs","company-"+c.company_id,"查看 "+jobCount+" 条岗位观察"):""].join("")+'</div></div></details>';
}

function landscapeWhen(value) {
  if (!value || !value.includes("T")) return value;
  return new Intl.DateTimeFormat("zh-CN",{timeZone:"Asia/Shanghai",dateStyle:"short",timeStyle:"short"}).format(new Date(value));
}
function landscapeJob(j,data,opened) {
  const c = data.byCompany[j.company_id];
  return '<details class="landscape-entry"'+(opened?' open':'')+'><summary><span><strong>'+esc(j.title)+'</strong><small>'+esc(c?.company_name||"")+' · '+esc(j.location||"")+'</small></span><span class="landscape-tag">'+esc(j.recruitment_status)+(j.due_for_review?" · 待复查":"")+'</span></summary>'+
    '<div class="landscape-detail">'+landscapeFields([["岗位 ID",j.job_id],["原招聘描述",j.status],["申请资格",j.eligibility],
      ["岗位要求",j.requirements],["团队",j.team],["类型",j.employment_type],["薪酬",j.salary],["首次发现",j.first_seen_at],
      ["最近核验",landscapeWhen(j.checked_at)],["最近尝试",landscapeWhen(j.last_attempt_at)],["复查结果",j.check_detail],["HTTP",j.check_http],
      ["官方职位编号",j.employer_job_id],["官方硬条件",j.official_requirements],["官方列示主体",j.official_employer],["下次核验",j.next_check_at],["建议行动",j.action],["备注",j.notes]])+
    '<details><summary>更新核验</summary><form class="landscape-form" data-research-action="job" data-id="'+esc(j.job_id)+'">'+
    '<label>招聘状态 <select name="recruitment_status">'+landscapeOptions(landscapeJobStates,j.recruitment_status)+'</select></label>'+
    '<label>核验日 <input name="checked_at" type="date" required value="'+esc(data.today)+'"></label>'+
    '<label>证据链接 <input name="evidence_url" type="url" value="'+esc(j.evidence_url||"")+'"></label>'+
    '<label>建议行动 <input name="next_action" value="'+esc(j.action||"")+'"></label>'+
    '<button class="button">保存核验</button></form></details>'+
    '<div class="landscape-links">'+landscapeLink(j.evidence_url,"打开岗位原文")+
    (j.check_url&&j.check_url!==j.evidence_url?landscapeLink(j.check_url,"最近复查入口"):"")+
    (c?researchLink("companies",c.company_id,c.company_name):"")+'</div></div></details>';
}

function landscapeSource(s, data, opened) {
  const alternatives = String(s.alternative_ids||"").split(",").filter(Boolean).map(id=>
    researchLink("sources",id,data.sourceIndex[id]?.name||id));
  return '<details class="landscape-entry"'+(opened?' open':'')+'><summary><span><strong>'+esc(s.name)+'</strong>'+landscapeSourceBadge(s.reference_weight,s.reference_weight==="重点参考")+'<small>'+esc(s.category||"")+'</small></span><span class="landscape-tag">'+esc(s.access)+' · '+esc(s.progress)+'</span></summary>'+
    '<div class="landscape-detail">'+landscapeFields([["参考依据",s.reference_note],["范围",s.scope],["原访问记录",s.access_status],["错误类型",s.error_type],
      ["连续失败",s.failed_attempts??"未记录"],["上次成功",landscapeWhen(s.last_success_at)],["下次重试",s.next_retry_at],
      ["关联企业",s.collected_count],["首来源新增",s.first_source_count],["信息稀缺性",s.scarcity],["原始来源组",s.source_family],["核验日期",s.checked_at]])+
    '<div class="landscape-links">'+landscapeLink(s.url,"打开原始信源")+alternatives.join("")+'</div></div></details>';
}

function landscapeResults() {
  const {data, view, param} = landscapePanel;
  const f = landscapeFilters[view];
  const query = (f.query||"").trim().toLowerCase();
  const matches = (...values) => values.some(value=>String(value||"").toLowerCase().includes(query));
  let entries;
  let render;
  if (view==="companies") {
    entries=data.companies.filter(c=>{
      const target=data.targetIndex[c.company_id];
      return (param==="focus"?c.lifecycle==="核心关注":param==="target"?Boolean(target):
        param==="ranking"?landscapeRating(target).label==="可进入正式排名":!param||param===c.company_id) &&
        (!f.sector||c.primary_sector===f.sector) && (!f.status||c.lifecycle===f.status) &&
        (!f.direction||String(c.directions||"").split(",").includes(f.direction)) &&
        matches(c.company_id,c.company_name,c.brand,c.english_name,c.business,c.primary_sector);
    }).sort((a,b)=>param==="ranking"?
      landscapeRating(data.targetIndex[b.company_id]).score-landscapeRating(data.targetIndex[a.company_id]).score:
      Number(b.lifecycle==="核心关注")-Number(a.lifecycle==="核心关注"));
    render=c=>landscapeCompany(c,data,param===c.company_id);
  } else if (view==="jobs") {
    entries=data.jobs.filter(j=>(!param||param===j.job_id||param==="company-"+j.company_id) &&
      (!f.status||j.recruitment_status===f.status) && (!f.direction||String(j.directions||"").split(",").includes(f.direction)) &&
      matches(j.title,j.team,j.requirements,data.byCompany[j.company_id]?.company_name,data.byCompany[j.company_id]?.brand));
    render=j=>landscapeJob(j,data,param===j.job_id);
  } else {
    entries=data.sources.filter(s=>(!param||param===s.source_id) && (!f.status||s.error_type===f.status) &&
      matches(s.name,s.category,s.scope,s.source_id,s.reference_weight));
    render=s=>landscapeSource(s,data,param===s.source_id);
  }
  document.querySelector("#landscape-count").textContent=entries.length+" 条";
  document.querySelector("#landscape-results").innerHTML=entries.map(render).join("") ||
    '<p class="landscape-empty">没有符合筛选条件的记录</p>';
}

const landscapeLabels = {companies:"企业",targets:"企业评分",jobs:"岗位",sources:"信源",links:"投递关联",settings:"设置"};
const landscapeFieldNames = {lifecycle:"企业状态",recruitment_status:"招聘状态",checked_at:"核验日期",business:"业务",
  shenzhen_evidence:"深圳线索",eligibility:"申请资格",evidence_url:"证据链接",company_name:"企业名称",
  title:"岗位名称",requirements:"岗位要求",next_check_at:"下次核验",error_type:"错误类型"};
const landscapeValue = value => value==null?"—":typeof value==="object"?JSON.stringify(value):String(value);
function landscapeChangeLink(c,data) {
  const view = c.kind==="targets"||c.kind==="links"?"companies":c.kind;
  const label = c.kind==="companies" ? data.byCompany[c.id]?.company_name :
    c.kind==="jobs" ? data.jobIndex[c.id]?.title : c.kind==="sources" ? data.sourceIndex[c.id]?.name : null;
  return label?researchLink(view,c.id,label):esc(c.label||c.id);
}
function landscapeDiff(change, pending=false) {
  const after = pending?change.after?.incoming:change.after;
  return (change.fields??[]).length?'<dl class="landscape-fields">'+change.fields.map(field=>
    '<div><dt>'+esc(landscapeFieldNames[field]||field)+'</dt><dd>'+
    (pending?'建议值 '+esc(landscapeValue(after?.[field])):esc(landscapeValue(change.before?.[field]))+' → '+esc(landscapeValue(after?.[field])))+
    '</dd></div>').join("")+'</dl>':"";
}
function landscapeReview(r,data) {
  const current = ({companies:data.byCompany,targets:data.targetIndex,jobs:data.jobIndex,sources:data.sourceIndex})[r.kind]?.[r.id];
  const canAccept = current && r.fields.length;
  return '<details class="landscape-entry"><summary><span>'+landscapeChangeLink({kind:r.kind,id:r.id},data)+
    '<small>'+esc(landscapeLabels[r.kind])+' · '+esc(r.reason)+'</small></span></summary><div class="landscape-detail">'+
    (canAccept?landscapeDiff({before:current,after:r.incoming,fields:r.fields}):'<p>核对来源后提交更正批次，或关闭这条复核。</p>')+
    '<div class="landscape-links">'+(canAccept?'<button type="button" class="button" data-review="'+esc(r.review_id)+'" data-decision="accept">采纳</button>':"")+
    '<button type="button" class="button" data-review="'+esc(r.review_id)+'" data-decision="dismiss">关闭复核</button></div></div></details>';
}
function landscapeInbox(data,param) {
  const day=/^\d{4}-\d\d-\d\d$/.test(param)?param:data.today;
  const runs=data.runs.filter(r=>r.day===day);
  const changes=runs.flatMap(r=>r.changes);
  const pending=data.reviews.filter(r=>r.status==="待复核").filter(r=>day===data.today||runs.some(run=>run.run_id===r.run_id));
  const failedOnDay=new Map(changes.filter(c=>c.kind==="jobs"&&c.after?.last_attempt_at).map(c=>[c.id,c.after]));
  const due=(day===data.today?data.jobs.filter(j=>j.due_for_review):
    [...failedOnDay.values()].filter(j=>j.check_result==="待复查")).filter(j=>data.byCompany[j.company_id]?.lifecycle!=="归档");
  const historical=runs.some(r=>r.historical);
  const groups=[
    ["新增企业",c=>c.kind==="companies"&&c.type==="新增"],
    ["新增岗位",c=>c.kind==="jobs"&&c.type==="新增"],
    ["岗位状态变化",c=>c.kind==="jobs"&&c.type==="状态变化"],
    ["岗位复查",c=>c.kind==="jobs"&&c.type==="变更"&&c.fields.includes("last_attempt_at")],
    ["企业重要变化",c=>["companies","targets"].includes(c.kind)&&["变更","状态变化"].includes(c.type)],
    ...(historical?[["企业历史复核",c=>c.kind==="companies"&&c.type.startsWith("历史复核")]]:[]),
    ["信源异常",c=>c.kind==="sources"&&c.after?.error_type&&c.after.error_type!=="无"]
  ];
  const jobChanges=[...new Map(changes.filter(c=>c.kind==="jobs"&&c.after?.recruitment_status).map(c=>[c.id,c])).values()];
  const actions=jobChanges.filter(c=>data.byCompany[c.after.company_id]?.lifecycle!=="归档" &&
    (c.after.action||["待核验","正在招聘"].includes(c.after.recruitment_status)));
  return '<section class="landscape-panel"><form id="landscape-day-form" class="landscape-form"><label>查看日期 <input type="date" name="day" required value="'+esc(day)+'"></label><button class="button">查看</button></form>'+
    (historical?'<p class="landscape-muted">历史批次从现存记录回放。企业首批以第一来源归属重建，已覆盖的历史字段值未留存。</p>':"")+
    (!runs.length?'<p class="landscape-muted">当天暂无发布记录。</p>':"")+
    groups.map(([title,filter])=>{
      const list=changes.filter(filter);
      return '<details class="landscape-inbox-group"'+(list.length>0&&list.length<=12?' open':'')+'><summary>'+title+'（'+list.length+'）</summary>'+
        '<ul>'+list.map(c=>'<li>'+landscapeChangeLink(c,data)+(c.type!=="新增"?landscapeDiff(c):"")+'</li>').join("")+'</ul></details>';
    }).join("")+
    '<details class="landscape-inbox-group" open><summary>待复核（'+(pending.length+due.length)+'）</summary>'+
    pending.map(r=>landscapeReview(r,data)).join("")+
    '<ul>'+due.map(j=>'<li>'+researchLink("jobs",j.job_id,j.title)+' · '+esc(j.check_result==="待复查"?j.check_detail:"已到复查日")+'</li>').join("")+'</ul></details>'+
    '<details class="landscape-inbox-group" open><summary>建议行动（'+actions.length+'）</summary><ul>'+
    actions.map(c=>'<li>'+landscapeChangeLink(c,data)+' · '+esc(c.after.action||(c.after.recruitment_status==="正在招聘"?"核对硬条件和投递入口":"核对原始招聘页和开放状态"))+'</li>').join("")+'</ul></details></section>';
}
function landscapeUpdate(data) {
  const pending=data.reviews.filter(r=>r.status==="待复核");
  return '<div class="landscape-overview"><section class="landscape-panel"><h2>导入批次</h2>'+
    '<form id="landscape-import" class="landscape-form"><label>批次 JSON <input type="file" accept=".json,application/json" required></label><button class="button">校验并预览</button></form>'+
    '<div id="landscape-preview"></div></section>'+
    '<section class="landscape-panel"><h2>核心关注</h2><p class="landscape-muted">当前 '+data.companies.filter(c=>c.lifecycle==="核心关注").length+' 家 · 建议 15–25 家</p>'+
    '<form class="landscape-form" data-research-action="limit"><label>数量上限 <input type="number" name="coreMax" min="1" max="500" value="'+esc(String(data.settings.coreMax))+'" required></label><button class="button">保存上限</button></form></section></div>'+
    '<section class="landscape-panel landscape-pending"><h2>待复核（'+pending.length+'）</h2>'+
    (pending.length?pending.map(r=>landscapeReview(r,data)).join(""):'<p class="landscape-muted">暂无待复核记录。</p>')+'</section>';
}

async function landscapePost(action,input) {
  const res=await fetch("/api/landscape/"+action,{method:"POST",headers:{"Content-Type":"application/json","X-Workbench-Client":"browser"},body:JSON.stringify(input)});
  const result=await res.json();
  if (!res.ok) throw new Error(result.error||"研究操作失败。");
  return result;
}
async function landscapeOperate(root, control, action, success, rerender=true) {
  const status=root.querySelector("#landscape-message");
  control.disabled=true;
  status.textContent="";
  try {
    await action();
    if (rerender) await renderLandscape(true,success);
    else status.textContent=success;
  } catch (error) {
    status.textContent=error.message;
  } finally {
    control.disabled=false;
  }
}

async function renderLandscape() {
  const root=document.querySelector("#landscape");
  root.innerHTML = '<p class="landscape-empty">公开体验未连接本机的企业研究数据库。</p>';
}
