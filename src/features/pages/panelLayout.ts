import { insidePanel } from "./panelContour";
import type { Page, PanelLayout, Project, Rect } from "../../shared/model";
import { layoutPage } from "./geometry";
import { rememberLayout } from "./layoutHistory";
import { preserveCropBasis } from "./panelGeometry";
export const defaultPanel = (rect: Rect, zIndex: number): PanelLayout => ({
  ...rect,
  shape: "rectangle",
  borderWidth: 0,
  borderColor: "#ffffff",
  zIndex,
});
export function panelAppearance(page: Page, id: string): PanelLayout {
  const rect = layoutPage(page).get(id);
  if (!rect) throw Error("Кадр не найден на странице");
  if (page.templateId === "custom" && page.panelLayouts?.[id])
    return { ...page.panelLayouts[id], ...rect };
  const style = defaultPanel(rect, page.frameIds.indexOf(id));
  if (page.templateId.startsWith("inset") && page.frameIds.indexOf(id) === 1) {
    style.borderWidth = 10;
    style.role = "inset";
  }
  return style;
}
export function panelOrder(page: Page): string[] {
  return [...page.frameIds].sort(
    (a, b) => panelAppearance(page, a).zIndex - panelAppearance(page, b).zIndex,
  );
}
export function makeCustom(page: Page) {
  const layouts = Object.fromEntries(
    page.frameIds.map((id) => [id, panelAppearance(page, id)]),
  );
  page.templateId = "custom";
  page.panelLayouts = { ...page.panelLayouts, ...layouts };
  return page;
}
export function constrainPanel(rect: Rect): Rect {
  const width = Math.max(60, Math.min(1080, rect.width)),
    height = Math.max(60, Math.min(1920, rect.height));
  return {
    x: Math.max(0, Math.min(1080 - width, rect.x)),
    y: Math.max(0, Math.min(1920 - height, rect.y)),
    width,
    height,
  };
}
export function updatePanel(
  project: Project,
  pageId: string,
  id: string,
  patch: Partial<PanelLayout>,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === pageId);
  if (!page?.frameIds.includes(id)) throw Error("Кадр не найден");
  preserveCropBasis(p.frames[id], panelAppearance(page, id));
  rememberLayout(
    page,
    page.frameIds.map((fid) => panelAppearance(page, fid)),
  );
  makeCustom(page);
  const next = { ...page.panelLayouts![id], ...patch };
  page.panelLayouts![id] = { ...next, ...constrainPanel(next) };
  return p;
}
export function movePanelLayer(
  project: Project,
  pageId: string,
  id: string,
  direction: "front" | "back" | "up" | "down",
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === pageId)!;
  makeCustom(page);
  const order = panelOrder(page),
    index = order.indexOf(id);
  if (index < 0) throw Error("Кадр не найден");
  order.splice(index, 1);
  const target =
    direction === "front"
      ? order.length
      : direction === "back"
        ? 0
        : direction === "up"
          ? Math.min(order.length, index + 1)
          : Math.max(0, index - 1);
  order.splice(target, 0, id);
  order.forEach((key, i) => (page.panelLayouts![key].zIndex = i));
  return p;
}
export function insetPanel(
  project: Project,
  pageId: string,
  id: string,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === pageId)!;
  const other = page.frameIds.find((fid) => fid !== id);
  if (!other) throw Error("Для вставки нужен ещё один кадр");
  const base = layoutPage(page).get(other)!;
  const width = Math.max(100, base.width * 0.4),
    height = Math.max(100, base.height * 0.4);
  return movePanelLayer(
    updatePanel(p, pageId, id, {
      x: base.x + base.width - width - 16,
      y: base.y + base.height - height - 16,
      width,
      height,
      borderWidth: 10,
      borderColor: "#ffffff",
      role: "inset",
    }),
    pageId,
    id,
    "front",
  );
}
export function hitPanel(page: Page, x: number, y: number): string | undefined {
  for (const id of panelOrder(page).reverse()) {
    const r = panelAppearance(page, id),
      u = (x - r.x) / r.width,
      v = (y - r.y) / r.height;
    if (!insidePanel(r, u, v)) continue;
    return id;
  }
}
