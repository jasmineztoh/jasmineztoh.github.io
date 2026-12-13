// Sample editions with original geometric jackets.
const editions = [
  ["设计中的设计","原研哉","#efece1","#272822",
    '<circle cx="65" cy="67" r="28" fill="#b63c29"/><path d="M20 98 65 38 108 98Z" fill="#faf8f2"/>'],
  ["悉达多","赫尔曼·黑塞","#284b43","#f4ddb0",
    '<circle cx="60" cy="56" r="21"/>'+Array.from({length:10},(_,i)=>`<path d="M0 ${72+i*4}q20 -8 40 0t40 0t40 0" stroke="#284b43" stroke-width="2" fill="none"/>`).join("")],
  ["看不见的城市","伊塔洛·卡尔维诺","#c36045","#fff0ce",
    '<path d="M0 110V60H27V85H50V44H70V76H92V54H120V110Z"/><path fill="#65352b" d="M12 110V86a10 10 0 0 1 20 0v24M60 110V72a9 9 0 0 1 18 0v38M99 110V89h12v21"/>'],
  ["思考，快与慢","丹尼尔·卡尼曼","#edcd76","#222e32",
    Array.from({length:12},(_,i)=>`<ellipse cx="60" cy="65" rx="42" ry="17" transform="rotate(${i*10} 60 65)" fill="none" stroke="currentColor"/>`).join("")],
  ["瓦尔登湖","亨利·戴维·梭罗","#d5e1db","#234751",
    '<circle cx="85" cy="45" r="14" fill="#d88559"/><path d="M0 82 33 40 65 77 89 60 120 82Z"/><path d="M0 85 33 109 65 88 89 97 120 85Z" opacity=".4"/>'],
  ["人类简史","尤瓦尔·赫拉利","#313849","#f2e4c5",
    '<circle cx="59" cy="70" r="35" fill="#c57554"/><path d="M23 74Q94 15 100 74Q69 108 23 74Z"/><circle cx="65" cy="69" r="15" fill="#313849"/>']
]
export const bookGrid = (start,end) => `<div class="library">${editions.slice(start,end).map(([title,author,paper,ink,art])=>`
  <a href="https://www.google.com/search?tbm=bks&amp;q=${encodeURIComponent(title+' '+author)}" target="_blank" rel="noopener noreferrer" aria-label="在 Google 图书搜索《${title}》 · ${author}（新标签页）">
    <div class="cover" style="background-color:${paper};color:${ink}">
      <svg viewBox="0 0 120 180" fill="currentColor" aria-hidden="true">
        <text x="63" y="32" text-anchor="middle" font-size="15">${title}</text>
        <g transform="translate(0 22)">${art}</g>
        <text x="63" y="159" text-anchor="middle" font-size="8">${author}</text>
      </svg>
      <span>Google 图书 ↗</span>
    </div>
    <strong>${title}</strong><small>${author}</small>
  </a>`).join("")}</div>`
export const library = bookGrid()
