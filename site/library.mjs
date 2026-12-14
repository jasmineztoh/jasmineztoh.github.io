// Each jacket comes from the linked WeRead edition's cover image.
const editions = [
  [
    "design",
    "斯坦福大学人生设计课",
    "比尔·柏奈特、戴夫·伊万斯",
    "https://weread.qq.com/web/bookDetail/684328c05e0df8684f6d7bb"
  ],
  [
    "parachute",
    "你的降落伞是什么颜色？",
    "理查德·尼尔森·鲍利斯",
    "https://weread.qq.com/web/bookDetail/82232cb0716d0439822cf17"
  ],
  [
    "habit",
    "习惯的力量",
    "查尔斯·都希格",
    "https://weread.qq.com/web/bookDetail/92b3225059b41292bed0364"
  ],
  [
    "now",
    "当下的力量",
    "埃克哈特·托利",
    "https://weread.qq.com/web/bookDetail/5b932bd05cf3215b92b7cd5"
  ],
  [
    "earth",
    "新世界",
    "艾克哈特·托尔",
    "https://weread.qq.com/web/bookDetail/d8e32880811e326cdg015171"
  ],
  [
    "siddhartha",
    "悉达多",
    "赫尔曼·黑塞",
    "https://weread.qq.com/web/bookDetail/3a832f705d0d1f3a8ec72ff"
  ]
]

export function bookGrid(filter = () => true) {
  return `<div class="library">${editions.filter(([id])=>filter(id)).map(([id,title,author,link])=>`
    <a href="${link}" target="_blank" rel="noopener noreferrer" aria-label="微信读书《${title}》 · ${author}（新标签页）">
      <div class="cover">
        <img src="/books/${id}.jpg" alt="《${title}》封面" loading="lazy">
        <span>微信读书 ↗</span>
      </div>
      <strong>${title}</strong><small>${author}</small>
    </a>`).join("")}</div>`
}
