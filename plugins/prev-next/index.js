import { h } from "preact"
import { transformLink } from "@quartz-community/utils"

function links(value, fileData, allFiles, strategy) {
  const entries = Array.isArray(value) ? value : [value]
  return entries.flatMap((entry) => {
    if (typeof entry !== "string") return []
    const match = entry.trim().match(/^\[\[([^\]|]*)(?:\|([^\]]+))?\]\]$/)
    if (!match) return []
    const target = match[1].trim()
    if (!target || target === "#") return []
    const title = match[2]?.trim() || target.split("#")[0].split("/").pop() || target.slice(1)
    const href = transformLink(fileData.slug, target, {
      strategy,
      allSlugs: allFiles.map((file) => file.slug).filter(Boolean),
    })
    return [{ href, title }]
  })
}

export function PrevNext() {
  const Component = ({ fileData, allFiles, cfg }) => {
    const frontmatter = fileData.frontmatter || {}
    const strategy = cfg.links?.markdownLinkResolution || "shortest"
    const prev = links(frontmatter.prev, fileData, allFiles, strategy)
    const next = links(frontmatter.next, fileData, allFiles, strategy)
    if (!prev.length && !next.length) return null
    const side = (label, items, className) => h("div", { class: className },
      items.length ? h("span", { class: "prev-next-label" }, label) : null,
      ...items.map(({ href, title }) => h("a", { class: "internal", href }, title)))
    return h("nav", { class: "prev-next", "aria-label": "Previous and next pages" },
      side("← Previous", prev, "prev-next-prev"), side("Next →", next, "prev-next-next"))
  }
  Component.css = `.prev-next{display:flex;justify-content:space-between;gap:1rem;margin:2rem 0}.prev-next>div{display:flex;flex-direction:column;gap:.35rem;max-width:48%}.prev-next-next{text-align:right;margin-left:auto}.prev-next-label{font-weight:600;color:var(--gray)}`
  return Component
}
