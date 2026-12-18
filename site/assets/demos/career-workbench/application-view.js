"use strict";

const applicationBatch = (() => {
  const leaseMs = 15 * 60 * 1000;
  const labels = {
    queued:"待处理", active:"填写中", ready:"待核对提交", missing:"待补信息",
    verification:"需人工验证", unavailable:"无法访问", review:"需人工核对",
    interrupted:"上次中断", submitted:"已确认提交"
  };

  function plannedDate(company) {
    return company.plannedApplicationDate ??
      (company.status === "watch" && !company.applicationReceipt ? company.applicationDate : "") ?? "";
  }

  function today() {
    return new Intl.DateTimeFormat("en-CA",{
      timeZone:"Asia/Shanghai", year:"numeric", month:"2-digit", day:"2-digit"
    }).format(new Date());
  }

  function applicationLink(company) {
    const value = String(company.applicationLink || company.jobUrl || "").trim();
    try {
      const url = new URL(value);
      return ["http:","https:"].includes(url.protocol)&&!url.username&&!url.password ? value : "";
    } catch { return ""; }
  }

  function snapshot(state, date, now = Date.now()) {
    const companies = state?.companies || [];
    const byId = new Map(companies.map(company => [company.id, company]));
    const stored = state?.applicationDays?.[date];
    const attempts = Array.isArray(stored) ? stored : [];
    const jobs = [];
    const seen = new Set();
    for (const entry of attempts) {
      const company = byId.get(entry.companyId);
      if (!company || entry.status === "removed") continue;
      const submitted = company.applicationReceipt?.submittedDate;
      const moved = company.status !== "watch" || plannedDate(company) !== date;
      if (moved && !submitted) continue;
      let status = entry.status;
      let note = entry.note || "";
      if (submitted) {
        status = "submitted";
        note = "";
      } else if (status === "active" && entry.expiresAt <= now) {
        status = "interrupted";
        note = "上次填写中断，请核对原页面。";
      }
      jobs.push({
        companyId:company.id, name:company.name, job:company.job || "", status, note,
        url:applicationLink(company),
        draftUrl:entry.draftUrl || "", browserTab:entry.browserTab || ""
      });
      seen.add(company.id);
    }
    for (const company of companies) {
      if (seen.has(company.id) || company.status !== "watch" || company.applicationReceipt || plannedDate(company) !== date) continue;
      jobs.push({
        companyId:company.id, name:company.name, job:company.job || "", status:"queued", note:"",
        url:applicationLink(company)
      });
    }
    const counts = Object.fromEntries(Object.keys(labels).map(status => [status,0]));
    for (const job of jobs) counts[job.status]++;
    return {date,total:jobs.length,processed:jobs.length-counts.queued-counts.active,counts,jobs};
  }

  return {leaseMs,labels,plannedDate,today,snapshot};
})();

if (typeof module !== "undefined") module.exports = applicationBatch;
