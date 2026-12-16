// Jackets and links refer to the same edition. Keep the full shelf in reading-list order.
const editions = [
  ["conversations","关键对话","约瑟夫·格雷尼等","https://weread.qq.com/web/bookDetail/3c632c10813ab7afbg016b8f"],
  ["give-take","Give and Take","Adam Grant","https://www.penguinrandomhouse.com/books/312425/give-and-take-by-adam-grant/",293,450],
  ["terre","人的大地","安托万·德·圣埃克苏佩里","https://weread.qq.com/web/bookDetail/95232c70813ab6e41g014f2f",250,376],
  ["latte","拿铁因素","戴维·巴赫、约翰·戴维·曼恩","https://weread.qq.com/web/bookDetail/a1a32200813ab9e87g014bf7"],
  ["liberty","论自由","约翰·穆勒","https://weread.qq.com/web/bookDetail/90432eb0813ab8148g0133a8"],
  ["parachute","你的降落伞是什么颜色？","理查德·尼尔森·鲍利斯","https://weread.qq.com/web/bookDetail/82232cb0716d0439822cf17"],
  ["earth","新世界","艾克哈特·托尔","https://weread.qq.com/web/bookDetail/d8e32880811e326cdg015171",396,616],
  ["questions","学会提问","尼尔·布朗、斯图尔特·基利","https://weread.qq.com/web/bookDetail/e6832d3072620d9be68aabf"],
  ["naval","纳瓦尔宝典","埃里克·乔根森","https://weread.qq.com/web/bookDetail/e1e32b00729fc94fe1e824d"],
  ["design","斯坦福大学人生设计课","比尔·柏奈特、戴夫·伊万斯","https://weread.qq.com/web/bookDetail/684328c05e0df8684f6d7bb"],
  ["pilates","普拉提解剖学","瑞尔·艾萨考维兹、卡伦·克利平格","https://weread.qq.com/web/bookDetail/9e032d20813abb540g013c7e"],
  ["meditations","沉思录","马可·奥勒留","https://weread.qq.com/web/bookDetail/56532600813abab7fg01859c",250,363],
  ["misogyny","厌女","上野千鹤子","https://weread.qq.com/web/bookDetail/67632250813ab6d7bg014522",250,362],
  ["rockefeller","洛克菲勒自传","约翰·D. 洛克菲勒","https://weread.qq.com/web/bookDetail/3fb328905e447f3fbf9f22f"],
  ["thinking","思考，快与慢","丹尼尔·卡尼曼","https://weread.qq.com/web/bookDetail/af83263058c217af81f8979"],
  ["gene","自私的基因","理查德·道金斯","https://weread.qq.com/web/bookDetail/fb732f6071691b6efb7de4b"],
  ["habit","习惯的力量","查尔斯·都希格","https://weread.qq.com/web/bookDetail/92b3225059b41292bed0364"],
  ["long-view","远见","布赖恩·费瑟斯通豪","https://weread.qq.com/web/bookDetail/3df32b10716980193df67f5"],
  ["interests","以利为利","周飞舟","https://weread.qq.com/web/bookDetail/1e7326a0813ab7b45g014524",250,357],
  ["cycle","周期","霍华德·马克斯","https://weread.qq.com/web/bookDetail/af132b10717c563aaf1555f"],
  ["franklin","富兰克林自传","本杰明·富兰克林","https://weread.qq.com/web/bookDetail/8d532630813abc3e9g0129f7",250,333],
  ["investing","投资最重要的事","霍华德·马克斯","https://weread.qq.com/web/bookDetail/23b32190718129b023bebda"],
  ["freedom","财富自由之路","李笑来","https://weread.qq.com/web/bookDetail/e8b327c0811e372ffg0178c5",428,429],
  ["active-funds","主动基金投资指南","银行螺丝钉","https://weread.qq.com/web/bookDetail/6f532d40813ab7c0eg014efe",250,333],
  ["systems","系统之美","德内拉·梅多斯","https://weread.qq.com/web/bookDetail/73232d007165ecc9732b6ee"],
  ["control","失控","凯文·凯利","https://weread.qq.com/web/bookDetail/8333202058318c833b4a523"],
  ["factfulness","事实","汉斯·罗斯林等","https://weread.qq.com/web/bookDetail/14b3246071831d1514b1198"],
  ["dopamine","贪婪的多巴胺","丹尼尔·利伯曼、迈克尔·E.朗","https://weread.qq.com/web/bookDetail/92932780727b2999929fce4"],
  ["antifragile","反脆弱","纳西姆·尼古拉斯·塔勒布","https://weread.qq.com/web/bookDetail/0633241059b4260632af2bf"],
  ["lifetime","一生的旅程","罗伯特·艾格、乔尔·洛弗尔","https://weread.qq.com/web/bookDetail/f12326b071d88314f12ac8e"],
  ["positioning","定位","艾·里斯、杰克·特劳特","https://weread.qq.com/web/bookDetail/e6d32090593252e6dab9ab2"],
  ["inferiority","自卑与超越","阿尔弗雷德·阿德勒","https://weread.qq.com/web/bookDetail/be932230813ab9941g010d2f"],
  ["ten-years","定投十年财务自由","银行螺丝钉","https://weread.qq.com/web/bookDetail/49d32d20719997e949dba3b"],
  ["money","金钱心理学","摩根·豪泽尔","https://weread.qq.com/web/bookDetail/63132920813abb66eg010015",250,372],
  ["effective","高效能人士的七个习惯","史蒂芬·柯维","https://weread.qq.com/web/bookDetail/56d325907203e8a856def7f",250,333],
  ["work","工作、消费主义和新穷人","齐格蒙特·鲍曼","https://weread.qq.com/web/bookDetail/c9d327e0727abffcc9d74ab"],
  ["influence","影响力","罗伯特·西奥迪尼","https://weread.qq.com/web/bookDetail/f5e32d805c9082f5e041522"],
  ["communication","非暴力沟通","马歇尔·卢森堡","https://weread.qq.com/web/bookDetail/b7d32470813ab7e0eg015e3f",250,371]
]

const featured = ["systems", "thinking", "factfulness", "questions", "positioning", "influence", "control", "antifragile"]

export function bookGrid(ids) {
  const books = ids ? ids.map(key => editions.find(([id]) => id === key)) : editions
  return `<div class="library">${books.map(([id,title,author,link,width=250,height=360])=>{
    const label = id === "give-take" ? "出版社" : "微信读书"
    const jacket = id === "earth" ? " jacket-photo" : id === "freedom" ? " jacket-freedom" : (width === 250 && height === 360) ? "" : " jacket-fit"
    return `
    <a href="${link}" target="_blank" rel="noopener noreferrer" aria-label="${label}《${title}》 · ${author}（新标签页）">
      <div class="cover">
        <div class="jacket${jacket}">
          <img src="/books/${id}.jpg" alt="《${title}》封面" width="${width}" height="${height}" loading="lazy">
        </div>
        <span class="book-link" aria-hidden="true">${label}
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 3h6v6m0-6-9 9M7 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-3"/>
          </svg>
        </span>
      </div>
      <strong>${title}</strong><small>${author}</small>
    </a>`
  }).join("")}</div>`
}

export const featuredBooks = bookGrid(featured)
