import { uid, type Project } from "../../shared/model";
export function transferTextToScript(
  project: Project,
  frameId: string,
  variantId: string,
  textId: string,
): Project {
  const p = structuredClone(project),
    f = p.frames[frameId],
    t = f.variants
      .find((v) => v.id === variantId)
      ?.lettering.find((t) => t.id === textId);
  if (!t) throw Error("Текст не найден");
  const existing = f.texts.find((s) => s.id === t.sourceTextId);
  if (existing) existing.text = t.text;
  else {
    const id = uid();
    f.texts.push({ id, kind: t.kind, text: t.text });
    t.sourceTextId = id;
  }
  f.prompt.sourceRevision = -1;
  return p;
}
