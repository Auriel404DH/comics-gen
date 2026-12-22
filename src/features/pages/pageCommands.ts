import { uid, makePage, makeFrame, type Project } from "../../shared/model";
export function addPage(project: Project, index: number): Project {
  const p = structuredClone(project);
  p.pages.splice(index, 0, makePage(uid(), []));
  return p;
}
export function addFrame(
  project: Project,
  pageId: string,
  index: number,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((x) => x.id === pageId);
  if (!page) throw Error("Страница не найдена");
  if (page.frameIds.length >= 8)
    throw Error("На странице максимум 8 кадров. Добавьте новую страницу.");
  const id = uid();
  p.frames[id] = makeFrame({
    id,
    action: "",
    composition: "",
    characterIds: [],
    locationIds: [],
    texts: [],
  });
  page.frameIds.splice(index, 0, id);
  page.templateId = `grid-${page.frameIds.length}`;
  return p;
}
export function moveFrame(
  project: Project,
  id: string,
  pageId: string,
  index: number,
): Project {
  const p = structuredClone(project);
  const to = p.pages.find((s) => s.id === pageId),
    from = p.pages.find((s) => s.frameIds.includes(id));
  if (!to || !from) throw Error("Кадр или страница не найдены");
  if (to !== from && to.frameIds.length >= 8)
    throw Error("На странице максимум 8 кадров");
  from.frameIds = from.frameIds.filter((f) => f !== id);
  to.frameIds.splice(Math.max(0, index), 0, id);
  from.templateId = `grid-${from.frameIds.length}`;
  to.templateId = `grid-${to.frameIds.length}`;
  return p;
}
export function reorderPages(project: Project, pageIds: string[]): Project {
  if (
    new Set(pageIds).size !== project.pages.length ||
    pageIds.some((id) => !project.pages.some((p) => p.id === id))
  )
    throw Error("Неверный порядок страниц");
  return {
    ...structuredClone(project),
    pages: pageIds.map((id) =>
      structuredClone(project.pages.find((p) => p.id === id)!),
    ),
  };
}
export function applyTemplate(
  project: Project,
  id: string,
  templateId: string,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === id)!;
  if (!new RegExp(`^(grid|hero)-${page.frameIds.length}$`).test(templateId))
    throw Error("Шаблон не соответствует числу кадров");
  page.templateId = templateId;
  return p;
}
