const { FileSystemAdapter, MarkdownView, Notice, Plugin } = require("obsidian")
const { execFile } = require("node:child_process")
const { readFile, realpath } = require("node:fs/promises")
const { join } = require("node:path")
const { setTimeout } = require("node:timers/promises")

const { MarkdownRenderChild, Modal, normalizePath, stringifyYaml } = require("obsidian")

const folder = "公开发布"
const sections = ["长文", "随手记", "知识主题沉淀", "作品", "图书馆"]
const boardPath = folder + "/写作板.md"

function button(parent, label, onClick, primary = false) {
  const el = parent.createEl("button", {text: label, cls: primary ? "mod-cta" : ""})
  el.type = "button"
  el.addEventListener("click", async () => {
    el.disabled = true
    try { await onClick() }
    catch (error) { new Notice(error.message, 8000) }
    finally { el.disabled = false }
  })
  return el
}

class Board extends MarkdownRenderChild {
  constructor(el, plugin) {
    super(el)
    this.plugin = plugin
    this.app = plugin.app
  }

  onload() {
    const marks = this.app.metadataCache
    const vault = this.app.vault
    this.registerEvent(marks.on("changed", () => this.schedule()))
    for (const event of ["create", "delete", "rename"]) {
      this.registerEvent(vault.on(event, () => this.schedule()))
    }
    this.render()
  }

  onunload() { clearTimeout(this.refreshTimer) }

  schedule() {
    clearTimeout(this.refreshTimer)
    this.refreshTimer = setTimeout(() => this.render(), 120)
  }

  render() {
    const root = this.containerEl
    root.empty()
    root.addClass("jasmine-writing-board")
    const toolbar = root.createDiv({cls: "jasmine-board-toolbar"})
    button(toolbar, "发布到网站", () => this.plugin.publish(), true)
    toolbar.createEl("a", {text:"打开网站 ↗", href:this.plugin.settings.siteUrl})
    const files = this.app.vault.getMarkdownFiles()
    for (const section of sections) {
      const group = root.createEl("section")
      const heading = group.createDiv({cls:"jasmine-board-toolbar"})
      heading.createEl("h2", {text:section})
      button(heading, "新建", () => this.newDraft(section))
      const notes = files.filter(file => file.parent?.path === folder + "/" + section)
        .map(file => ({file, meta:this.app.metadataCache.getFileCache(file)?.frontmatter || {}}))
        .sort((a,b) => String(b.meta.date || "").localeCompare(String(a.meta.date || ""))
          || String(a.meta.title || a.file.basename).localeCompare(String(b.meta.title || b.file.basename), "zh"))
      if (!notes.length) group.createEl("p", {text:"暂无稿件"})
      for (const {file, meta} of notes) {
        const row = group.createDiv({cls:"jasmine-board-row"})
        button(row, String(meta.title || file.basename), () => this.app.workspace.getLeaf(false).openFile(file))
          .addClass("jasmine-board-title")
        row.createSpan({text:meta.publish === true ? "标记公开" : "草稿", cls:"jasmine-board-state"})
        button(row, meta.publish === true ? "转为草稿" : "标记公开", () => this.setPublic(file))
        const remove = button(row, "移到废纸篓", () => this.confirmDelete(file))
        remove.setAttribute("aria-label", "移到废纸篓 " + String(meta.title || file.basename))
      }
    }
  }

  newDraft(section) {
    const modal = new Modal(this.app)
    modal.contentEl.createEl("h2", {text:"新建" + section})
    const input = modal.contentEl.createEl("input", {type:"text", placeholder:"文章标题"})
    input.setAttribute("aria-label", "文章标题")
    const create = button(modal.contentEl, "创建草稿", async () => {
      const title = input.value.trim()
      if (!title || /[<>:"/\\|?*]/.test(title) || /[. ]$/.test(title) || /^[._]/.test(title)) {
        throw new Error("请输入可用的标题，避免以点或下划线开头以及使用文件名特殊符号。")
      }
      const dir = normalizePath(folder + "/" + section)
      if (!this.app.vault.getAbstractFileByPath(dir)) await this.app.vault.createFolder(dir)
      const path = normalizePath(dir + "/" + title + ".md")
      if (this.app.vault.getAbstractFileByPath(path)) throw new Error("这个栏目已有同名稿件。")
      const date = new Date()
      const localDate = [date.getFullYear(), date.getMonth()+1, date.getDate()]
        .map(value => String(value).padStart(2,"0")).join("-")
      const yaml = stringifyYaml({title, description:"", publish:false, date:localDate, stage:"seedling"})
      const file = await this.app.vault.create(path, "---\n" + yaml.trimEnd() + "\n---\n\n")
      modal.close()
      await this.app.workspace.getLeaf(false).openFile(file)
    }, true)
    input.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.isComposing) create.click()
    })
    modal.open()
    input.focus()
  }

  async setPublic(file) {
    await this.app.fileManager.processFrontMatter(file, data => { data.publish = data.publish !== true })
    new Notice("标记已更新。点击「发布到网站」将改动同步到公网。")
  }

  confirmDelete(file) {
    const modal = new Modal(this.app)
    modal.contentEl.createEl("h2", {text:"移到废纸篓"})
    modal.contentEl.createEl("p", {text:file.basename + "将从写作板移除。再次发布后，网站会撤下对应文章。"})
    button(modal.contentEl, "取消", () => modal.close())
    const remove = button(modal.contentEl, "移到废纸篓", async () => {
      await this.app.vault.trash(file, false)
      modal.close()
    })
    remove.addClass("mod-warning")
    modal.open()
  }
}

function registerWritingBoard(plugin) {
  plugin.addRibbonIcon("layout-list", "打开写作板", () => {
    plugin.app.workspace.openLinkText(boardPath, "", false, {state:{mode:"preview"}})
  })
  plugin.addCommand({
    id:"writing-board", name:"打开写作板",
    callback:() => plugin.app.workspace.openLinkText(boardPath, "", false, {state:{mode:"preview"}}),
  })
  plugin.registerMarkdownCodeBlockProcessor("jasmine-writing-board", (_source, el, context) => {
    if (context.sourcePath === boardPath) context.addChild(new Board(el, plugin))
  })
}

const publicFolder = "公开发布"

module.exports = class JasmineSitePublisher extends Plugin {
  async onload() {
    this.settings = await this.loadData()
    const publish = () => this.publish()
    registerWritingBoard(this)
    this.ribbon = this.addRibbonIcon("upload-cloud", "发布到网站", publish)
    this.ribbon.addClass("jasmine-site-publisher")
    this.addCommand({ id: "publish", name: "发布到网站", callback: publish })
  }

  async saveOpenArticle() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView)
    const file = view?.file
    if (!file?.path.startsWith(publicFolder + "/") || view.getMode() !== "source") return

    const normalize = text => text.replace(/\r\n/g, "\n")
    if (normalize(await this.app.vault.read(file)) === normalize(view.getViewData())) return
    view.requestSave()
    for (let attempt = 0; attempt < 25; attempt++) {
      await setTimeout(200)
      if (view.file !== file) throw new Error("当前笔记已切换，请在保存后重新发布。")
      if (normalize(await this.app.vault.read(file)) === normalize(view.getViewData())) return
    }
    throw new Error("当前笔记还没有保存，请保存后重新发布。")
  }

  async verifySource() {
    const adapter = this.app.vault.adapter
    if (!(adapter instanceof FileSystemAdapter)) throw new Error("请在电脑上的 Obsidian 中发布。")
    const expected = await realpath(join(adapter.getBasePath(), publicFolder))
    const settings = JSON.parse(await readFile(join(this.settings.project, ".publish-local.json"), "utf8"))
    if (await realpath(settings.source) !== expected) throw new Error("网站的发布目录与当前知识库不一致。")
  }

  async publish() {
    if (this.running) {
      new Notice("正在发布，完成后会显示结果。")
      return
    }
    this.running = true
    this.ribbon.setAttribute("aria-busy", "true")
    const notice = new Notice("正在发布「公开发布」里的已标记文章…", 0)
    try {
      await this.verifySource()
      await this.saveOpenArticle()
      const { project, node } = this.settings
      await new Promise((resolve, reject) => {
        const job = execFile(node, [join(project, "site", "publish.mjs")], {
          cwd: project,
          windowsHide: true,
          timeout: 660000,
          encoding: "utf8",
          env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "never" },
        }, (error, stdout, stderr) => {
          if (stdout.includes("已上线：") && !error) resolve()
          else {
            const lines = stderr.trim().split(/\r?\n/)
            const reason = stdout.split(/\r?\n/).find(line => line.startsWith("GitHub 已收到更新"))
              || lines.find(line => line.startsWith("Error:"))
              || lines.find(line => line.startsWith("fatal:"))
              || error?.message
              || "暂时未能确认网站已更新。"
            reject(new Error(reason.slice(0, 220)))
          }
        })
        job.stdout?.on("data", chunk => {
          if (chunk.includes("已同步 GitHub")) notice.setMessage("已同步 GitHub，正在等网站更新…")
        })
      })
      const message = document.createDocumentFragment()
      message.append("已上线。")
      const link = document.createElement("a")
      link.href = this.settings.siteUrl
      link.target = "_blank"
      link.rel = "noopener noreferrer"
      link.textContent = "打开网站 ↗"
      message.append(link)
      new Notice(message, 12000)
    } catch (error) {
      new Notice(`发布未完成：${error.message}`, 16000)
    } finally {
      notice.hide()
      this.ribbon.removeAttribute("aria-busy")
      this.running = false
    }
  }
}
