import type { LessonMaterial, MaterialKind } from "./types"

/** Типи матеріалів, які можна додати до розділу (референс: `MAT`). */
export const MATERIAL_KINDS: { kind: MaterialKind; label: string }[] = [
  { kind: "file", label: "Файл" },
  { kind: "page", label: "Сторінка" },
  { kind: "assign", label: "Завдання" },
  { kind: "quiz", label: "Тест" },
  { kind: "url", label: "Посилання" },
  { kind: "folder", label: "Папка" },
  { kind: "label", label: "Напис" },
]

/** Шаблони нових матеріалів (референс: `DN`). */
export const MATERIAL_TEMPLATES: Record<
  Exclude<MaterialKind, "section">,
  { title: string; meta: string; url: string | null }
> = {
  file: { title: "Нова лекція", meta: "Файл", url: null },
  page: { title: "Нова сторінка", meta: "Сторінка", url: null },
  assign: { title: "Нове завдання", meta: "Термін не встановлено", url: "#assignment" },
  quiz: { title: "Новий тест", meta: "Питань: 0", url: "#quiz" },
  url: { title: "Нове посилання", meta: "Зовнішнє посилання", url: null },
  folder: { title: "Нова папка", meta: "Папка · 0 файлів", url: null },
  label: { title: "Новий напис", meta: "", url: null },
}

/** Чи є вузол матеріалом (не темою і не написом). */
export function isMaterial(node: LessonMaterial): boolean {
  return node.kind !== "section" && node.kind !== "label"
}

/** Плоский список усіх матеріалів під вузлом. */
export function flatten(node: LessonMaterial): LessonMaterial[] {
  return [node, ...node.children.flatMap(flatten)]
}

/**
 * Кількість матеріалів і виконаних матеріалів у піддереві.
 * Написи та теми не враховуються (референс: `lv`).
 */
export function countMaterials(node: LessonMaterial): { done: number; total: number } {
  let total = 0
  let done = 0

  for (const child of node.children) {
    if (
      ["file", "page", "assign", "url", "folder"].includes(child.kind) &&
      child.showOnCoursePage === false
    ) {
      continue
    }

    if (isMaterial(child)) {
      total += 1

      if (child.completed) {
        done += 1
      }
    }

    const nested = countMaterials(child)

    total += nested.total
    done += nested.done
  }

  return { done, total }
}

/** Плоский список усіх матеріалів дерева. */
export function flattenTree(nodes: LessonMaterial[]): LessonMaterial[] {
  return nodes.flatMap(flatten)
}

export type MaterialLocation = {
  node: LessonMaterial
  /** Id контейнера: `null` — корінь, `"section:<id>"` — всередині теми. */
  parentId: string | null
  /** Батьківський контейнер вузла (`null` для верхнього рівня). */
  parent: LessonMaterial | null
  index: number
}

/** Знаходить вузол і його розміщення в дереві. */
export function findMaterial(
  nodes: LessonMaterial[],
  id: number,
  parentId: string | null = null,
  parent: LessonMaterial | null = null,
): MaterialLocation | null {
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index]

    if (node.id === id) {
      return { node, parentId, parent, index }
    }

    const found = findMaterial(node.children, id, `section:${node.id}`, node)

    if (found) {
      return found
    }
  }

  return null
}

/** Копіює дерево без вузла з заданим id. */
export function removeMaterial(nodes: LessonMaterial[], id: number): LessonMaterial[] {
  return nodes
    .filter((node) => node.id !== id)
    .map((node) => ({ ...node, children: removeMaterial(node.children, id) }))
}

/** Копіює дерево з вставкою вузла у контейнер на позицію. */
export function insertMaterial(
  nodes: LessonMaterial[],
  parentId: string | null,
  index: number,
  material: LessonMaterial,
): LessonMaterial[] {
  if (parentId === null) {
    const next = [...nodes]

    next.splice(index, 0, material)

    return next
  }

  return nodes.map((node) => {
    if (`section:${node.id}` === parentId) {
      const children = [...node.children]

      children.splice(index, 0, material)

      return { ...node, children }
    }

    return { ...node, children: insertMaterial(node.children, parentId, index, material) }
  })
}

/**
 * Переміщує вузол у нове місце.
 * Правила ідентичні референсу (`mv`): тема верхнього рівня — лише на верхній
 * рівень, підкатегорія — лише всередину теми верхнього рівня, матеріал — у тему
 * або підкатегорію. Вкладеність максимум дворівнева.
 */
export function moveMaterial(
  nodes: LessonMaterial[],
  id: number,
  targetParentId: string | null,
  targetIndex: number,
): LessonMaterial[] {
  const location = findMaterial(nodes, id)

  if (!location) {
    return nodes
  }

  const moving = location.node
  const isSection = moving.kind === "section"
  const isNested = location.parentId !== null

  if (targetParentId === null) {
    // На верхній рівень переносимо лише теми верхнього рівня (без батька).
    if (!isSection || isNested) {
      return nodes
    }
  } else {
    const target = findMaterial(nodes, Number(targetParentId.split(":")[1]))

    if (!target || target.node.kind !== "section" || target.node.id === id) {
      return nodes
    }

    // Підкатегорію можна переносити лише всередину теми верхнього рівня.
    if (isSection && (!isNested || target.parentId !== null)) {
      return nodes
    }
  }

  const without = removeMaterial(nodes, id)
  const adjustedIndex =
    location.parentId === targetParentId && location.index < targetIndex ? targetIndex - 1 : targetIndex

  return insertMaterial(without, targetParentId, adjustedIndex, moving)
}

/** Замінює назву вузла (для inline-редагування). */
export function renameMaterial(
  nodes: LessonMaterial[],
  id: number,
  title: string,
): LessonMaterial[] {
  return nodes.map((node) => {
    if (node.id === id) {
      return { ...node, title }
    }

    return { ...node, children: renameMaterial(node.children, id, title) }
  })
}

/** Перемикає видимість вузла та зберігає стан його дочірніх елементів. */
export function toggleMaterialHidden(nodes: LessonMaterial[], id: number): LessonMaterial[] {
  return nodes.map((node) => {
    if (node.id === id) {
      const hidden = !node.hidden

      const setHidden = (children: LessonMaterial[]): LessonMaterial[] =>
        children.map((child) => ({ ...child, hidden, children: setHidden(child.children) }))

      return { ...node, hidden, children: node.kind === "section" ? setHidden(node.children) : node.children }
    }

    return { ...node, children: toggleMaterialHidden(node.children, id) }
  })
}

/** Перемикає стан виконання матеріалу. */
export function toggleMaterial(
  nodes: LessonMaterial[],
  id: number,
  completed: boolean,
): LessonMaterial[] {
  return nodes.map((node) => {
    if (node.id === id) {
      return { ...node, completed }
    }

    return { ...node, children: toggleMaterial(node.children, id, completed) }
  })
}
