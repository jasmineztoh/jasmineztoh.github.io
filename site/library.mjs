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
        <div class="jacket${id === "earth" ? " jacket-photo" : ""}">
          <img src="/books/${id}.jpg" alt="《${title}》封面" ${id === "earth" ? 'width="396" height="616"' : 'width="250" height="360"'} loading="lazy">
        </div>
        <span class="book-link" aria-hidden="true">微信读书
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
            <path d="M11 3h6v6m0-6-9 9M7 4H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-3"/>
          </svg>
        </span>
      </div>
      <strong>${title}</strong><small>${author}</small>
    </a>`).join("")}</div>`
}
