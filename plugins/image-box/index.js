import path from "node:path"
import fs from "node:fs/promises"
import { createHash } from "node:crypto"
import sharp from "sharp"
import { visit } from "unist-util-visit"
import { slugifyFilePath } from "@quartz-community/utils"

const css = `
article .image-box { float: right; clear: right; width: min(18rem, 45%); margin: .4rem 0 1rem 1.25rem; padding: .55rem; border: 1px solid var(--lightgray); border-radius: 4px; background: var(--reading-muted-surface, var(--light)); box-sizing: border-box; }
article .image-box.image-box-left { float: left; clear: left; margin: .4rem 1.25rem 1rem 0; }
article .image-box a { display: block; background: transparent; padding: 0; }
article .image-box img { display: block; width: 100%; height: auto; border-radius: 2px; }
article .image-box figcaption { font-size: .9em; line-height: 1.4; margin-top: .5em; }
article .markdown-rendered { display: flow-root; }
@media (max-width: 600px) { article .image-box, article .image-box.image-box-left { float: none; width: min(100%, 22rem); margin: 1rem auto; } }
`
const norm = (s) => s.replaceAll("\\", "/")
const thumbnail = (file) => `static/image-box/${createHash("sha256").update(file).digest("hex").slice(0, 24)}.webp`
const hrefFrom = (slug, target) => {
  const rel = path.posix.relative(path.posix.dirname(slug || "index"), target)
  return rel.startsWith(".") ? rel : `./${rel}`
}
const descendants = (node, predicate) => {
  const found = []
  visit(node, "element", (item) => { if (predicate(item)) found.push(item) })
  return found
}
const classes = (node) => Array.isArray(node.properties?.className) ? node.properties.className : []
const textOf = (node) => node.type === "text" ? node.value : (node.children || []).map(textOf).join("")

export default function ImageBox() {
  return {
    name: "ImageBox",
    externalResources() { return { css: [{ content: css, inline: true }] } },
    htmlPlugins(ctx) {
      const files = new Map(ctx.allFiles.map((file) => [slugifyFilePath(norm(file)), norm(file)]))
      return [() => (tree, file) => {
        visit(tree, "element", (node) => {
          const kind = node.properties?.dataCallout ?? node.properties?.["data-callout"]
          if (kind !== "image-right" && kind !== "image-left") return
          const contentNode = descendants(node, (child) => classes(child).includes("callout-content"))[0]
          if (contentNode && textOf(contentNode).trim()) return
          const imgs = descendants(node, (child) => child.tagName === "img")
          if (imgs.length !== 1) return
          const img = imgs[0]
          const src = img.properties?.src
          if (typeof src !== "string" || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src)) return
          const pathname = src.split(/[?#]/)[0]
          let decoded
          try { decoded = decodeURIComponent(pathname) } catch { return }
          const pageDir = path.posix.dirname(file.data.slug || "index")
          const assetSlug = path.posix.normalize(decoded.startsWith("/") ? decoded.slice(1) : path.posix.join(pageDir, decoded))
          const original = files.get(assetSlug)
          if (!original) { console.warn(`ImageBox: cannot resolve ${src} in ${file.data.relativePath}`); return }
          const optimizable = /\.(?:png|jpe?g|webp)$/i.test(original)
          const title = descendants(node, (child) => classes(child).includes("callout-title-inner"))[0]
          const caption = title ? textOf(title).trim() : ""
          const imageProps = { ...img.properties, src: optimizable ? hrefFrom(file.data.slug, thumbnail(original)) : src, loading: "lazy", decoding: "async" }
          const children = [{ type: "element", tagName: "a", properties: { href: src, className: ["image-box-link"], "aria-label": `Open full-size image${caption ? `: ${caption}` : ""}` }, children: [{ type: "element", tagName: "img", properties: imageProps, children: [] }] }]
          if (caption && caption.toLowerCase() !== kind) children.push({ type: "element", tagName: "figcaption", properties: {}, children: [{ type: "text", value: caption }] })
          node.tagName = "figure"
          node.properties = { className: ["image-box", kind === "image-left" ? "image-box-left" : "image-box-right"], ...(optimizable ? { dataImageBoxSource: original } : {}) }
          node.children = children
        })
      }]
    },
    async *emit(ctx, content) {
      const sources = new Set()
      for (const [tree] of content) visit(tree, "element", (node) => { if (typeof node.properties?.dataImageBoxSource === "string") sources.add(node.properties.dataImageBoxSource) })
      for (const source of sources) {
        const allowed = new Set(ctx.allFiles.map(norm))
        if (!allowed.has(source)) throw new Error(`ImageBox: invalid asset ${source}`)
        const dest = path.join(ctx.argv.output, thumbnail(source))
        await fs.mkdir(path.dirname(dest), { recursive: true })
        await sharp(path.join(ctx.argv.directory, source), { animated: false }).rotate().resize({ width: 720, withoutEnlargement: true }).webp({ quality: 78 }).toFile(dest)
        yield dest
      }
    },
  }
}
