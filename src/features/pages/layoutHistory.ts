import {
  uid,
  type Page,
  type PanelLayout,
  type Project,
} from "../../shared/model";

export function rememberLayout(page: Page, panels: PanelLayout[]) {
  const previous = page.layoutHistory?.at(-1);
  if (
    previous &&
    JSON.stringify(previous.panels) === JSON.stringify(panels) &&
    JSON.stringify(previous.frameIds) === JSON.stringify(page.frameIds) &&
    previous.margin === page.margin &&
    previous.gutter === page.gutter &&
    previous.background === page.background
  )
    return;
  page.layoutHistory = [
    ...(page.layoutHistory ?? []),
    {
      id: uid(),
      name: page.layoutGeneration?.name ?? "Ручная разметка",
      frameIds: [...page.frameIds],
      panels: structuredClone(panels),
      margin: page.margin,
      gutter: page.gutter,
      background: page.background,
      ...(page.layoutGeneration ? { seed: page.layoutGeneration.seed } : {}),
    },
  ].slice(-20);
}
export function restorePreviousLayout(
  project: Project,
  pageId: string,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === pageId);
  if (!page) throw Error("Страница не найдена");
  const history = page.layoutHistory ?? [];
  let index = history.length - 1;
  while (
    index >= 0 &&
    JSON.stringify(history[index].frameIds) !== JSON.stringify(page.frameIds)
  )
    index--;
  if (index < 0)
    throw Error("Нет предыдущей разметки для текущего состава кадров");
  const saved = history[index];
  page.templateId = "custom";
  page.panelLayouts = Object.fromEntries(
    page.frameIds.map((id, i) => [id, structuredClone(saved.panels[i])]),
  );
  page.margin = saved.margin;
  page.gutter = saved.gutter;
  page.background = saved.background;
  page.layoutHistory = history.slice(0, index);
  delete page.layoutNeedsAdaptation;
  if (saved.seed !== undefined)
    page.layoutGeneration = { seed: saved.seed, name: saved.name };
  else delete page.layoutGeneration;
  return p;
}
