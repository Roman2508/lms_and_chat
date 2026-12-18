import type { MaterialAttachment } from "@/modules/lms/model/types"

const urls = import.meta.glob<string>("./preview-files/*", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
})

// Keep sample IDs stable when files are added or reordered.
function sampleId(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (Math.imul(hash, 31) + name.charCodeAt(i)) >>> 0
  }
  return -(hash + 1)
}

export const previewSamples: MaterialAttachment[] = Object.entries(urls)
  .map(([path, url]) => {
    const name = path.slice(path.lastIndexOf("/") + 1)
    return { id: sampleId(name), name, url, sizeLabel: "Демонстраційний файл" }
  })
  .sort((a, b) => a.name.localeCompare(b.name, "uk", { numeric: true }))
