import hljs from "highlight.js/lib/core"
import css from "highlight.js/lib/languages/css"
import javascript from "highlight.js/lib/languages/javascript"
import json from "highlight.js/lib/languages/json"
import markdown from "highlight.js/lib/languages/markdown"
import python from "highlight.js/lib/languages/python"
import xml from "highlight.js/lib/languages/xml"

const languages = { css, javascript, json, markdown, python, xml }
for (const [name, grammar] of Object.entries(languages)) {
  hljs.registerLanguage(name, grammar)
}

export function highlightCode(text: string, extension: string) {
  const aliases: Record<string, string> = { html: "xml", js: "javascript", py: "python", md: "markdown" }
  return hljs.highlight(text, { language: aliases[extension] ?? extension }).value
}
