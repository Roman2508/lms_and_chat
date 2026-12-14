const ALLOWED_TAGS = new Set([
  "A",
  "B",
  "BLOCKQUOTE",
  "BR",
  "EM",
  "H2",
  "H3",
  "HR",
  "I",
  "IMG",
  "LI",
  "OL",
  "P",
  "STRONG",
  "TABLE",
  "TBODY",
  "TD",
  "TH",
  "THEAD",
  "TR",
  "U",
  "UL",
])

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function safeUrl(value: string) {
  const trimmed = value.trim()
  if (/^(https?:|mailto:|\/|#)/i.test(trimmed)) return trimmed
  return ""
}

function serializeNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(node.textContent ?? "")
  }

  if (!(node instanceof Element)) return ""

  const tag = node.tagName
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "IFRAME" || tag === "OBJECT") return ""

  const children = Array.from(node.childNodes).map(serializeNode).join("")
  if (!ALLOWED_TAGS.has(tag)) return children

  if (tag === "BR" || tag === "HR") return `<${tag.toLowerCase()}>`

  if (tag === "IMG") {
    const src = safeUrl(node.getAttribute("src") ?? "")
    if (!src) return ""
    const alt = escapeHtml(node.getAttribute("alt") ?? "")
    return `<img src="${escapeHtml(src)}" alt="${alt}">`
  }

  if (tag === "A") {
    const href = safeUrl(node.getAttribute("href") ?? "")
    return href
      ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${children}</a>`
      : children
  }

  if (tag === "TD" || tag === "TH") {
    const colspan = Number(node.getAttribute("colspan"))
    const span = Number.isInteger(colspan) && colspan > 1 ? ` colspan="${colspan}"` : ""
    return `<${tag.toLowerCase()}${span}>${children}</${tag.toLowerCase()}>`
  }

  return `<${tag.toLowerCase()}>${children}</${tag.toLowerCase()}>`
}

/** Keep rich text to a small formatting allowlist before showing it to learners. */
export function sanitizeRichTextHtml(html: string | undefined) {
  if (!html || typeof DOMParser === "undefined") return ""

  const document = new DOMParser().parseFromString(html, "text/html")
  return Array.from(document.body.childNodes).map(serializeNode).join("")
}
