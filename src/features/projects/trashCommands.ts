import { uid, type Project, type TrashItem } from "../../shared/model";
import {
  framePromptAssets,
  variantPromptAssets,
} from "../../shared/promptAssets";
export function trashEntity(
  project: Project,
  kind: TrashItem["kind"],
  id: string,
): Project {
  const p = structuredClone(project),
    item: TrashItem = {
      id: uid(),
      kind,
      deletedAt: new Date().toISOString(),
      index: 0,
    };
  if (kind === "page") {
    const i = p.pages.findIndex((s) => s.id === id);
    if (i < 0) throw Error("Страница не найдена");
    const page = p.pages.splice(i, 1)[0];
    Object.assign(item, {
      index: i,
      page,
      frames: page.frameIds.map((f) => p.frames[f]),
    });
    page.frameIds.forEach((f) => delete p.frames[f]);
  } else if (kind === "frame") {
    const page = p.pages.find((s) => s.frameIds.includes(id));
    if (!page) throw Error("Кадр не найден");
    Object.assign(item, {
      parentId: page.id,
      index: page.frameIds.indexOf(id),
      frame: p.frames[id],
    });
    page.frameIds = page.frameIds.filter((f) => f !== id);
    if (page.templateId !== "custom")
      page.templateId = `grid-${page.frameIds.length}`;
    else page.layoutNeedsAdaptation = true;
    delete p.frames[id];
  } else {
    const f = Object.values(p.frames).find((f) =>
      f.variants.some((v) => v.id === id),
    );
    if (!f) throw Error("Вариант не найден");
    const i = f.variants.findIndex((v) => v.id === id);
    Object.assign(item, {
      parentId: f.id,
      index: i,
      variant: f.variants.splice(i, 1)[0],
    });
    if (f.activeVariantId === id) f.activeVariantId = f.variants[0]?.id;
  }
  p.trash.push(item);
  return p;
}
export function restoreEntity(
  project: Project,
  id: string,
  target?: { pageId: string; index: number },
): Project {
  const p = structuredClone(project),
    i = p.trash.findIndex((t) => t.id === id),
    t = p.trash[i];
  if (!t) throw Error("Объект не найден");
  if (t.kind === "page") {
    if (p.pages.some((s) => s.id === t.page!.id))
      throw Error("Страница с таким ID уже существует");
    if ((t.frames ?? []).some((f) => !!p.frames[f.id]))
      throw Error(
        "Кадр с таким ID уже существует. Новая версия не будет перезаписана.",
      );
    p.pages.splice(t.index, 0, t.page!);
    for (const f of t.frames ?? []) p.frames[f.id] = f;
  } else if (t.kind === "frame") {
    if (p.frames[t.frame!.id])
      throw Error(
        "Кадр с таким ID уже существует. Уберите его в корзину перед восстановлением старого.",
      );
    const page = p.pages.find((s) => s.id === (target?.pageId ?? t.parentId));
    if (!page || page.frameIds.length >= 8)
      throw Error("Выберите страницу, где меньше 8 кадров");
    p.frames[t.frame!.id] = t.frame!;
    page.frameIds.splice(target?.index ?? t.index, 0, t.frame!.id);
    if (page.templateId !== "custom")
      page.templateId = `grid-${page.frameIds.length}`;
    else page.layoutNeedsAdaptation = true;
  } else {
    const f = p.frames[t.parentId!];
    if (!f) throw Error("Сначала восстановите кадр");
    if (f.variants.some((v) => v.id === t.variant!.id))
      throw Error("Вариант с таким ID уже существует");
    f.variants.splice(t.index, 0, t.variant!);
    f.activeVariantId = t.variant!.id;
  }
  p.trash.splice(i, 1);
  return p;
}
export function purgeTrash(project: Project, ids: string[]): Project {
  const p = structuredClone(project);
  p.trash = p.trash.filter((t) => !ids.includes(t.id));
  const used = new Set([
    ...p.story.assetIds,
    ...p.style.exampleAssetIds,
    ...p.story.characters.flatMap((c) => c.assetIds),
    ...p.story.locations.flatMap((l) => l.assetIds),
  ]);
  const frame = (f: Project["frames"][string]) => {
    framePromptAssets(f).forEach((id) => used.add(id));
    f.prompt.config?.referenceIds.forEach((id) => used.add(id));
    f.variants.forEach((v) => used.add(v.assetId));
    f.referenceIds.forEach((id) => used.add(id));
  };
  Object.values(p.frames).forEach(frame);
  for (const t of p.trash) {
    if (t.frame) frame(t.frame);
    t.frames?.forEach(frame);
    if (t.variant) {
      used.add(t.variant.assetId);
      variantPromptAssets(t.variant).forEach((id) => used.add(id));
    }
  }
  for (const id of Object.keys(p.assets))
    if (!used.has(id)) delete p.assets[id];
  return p;
}
