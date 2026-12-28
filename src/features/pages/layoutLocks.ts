import type { Project } from "../../shared/model";
import { makeCustom } from "./panelLayout";
export function setPanelLocked(
  project: Project,
  pageId: string,
  frameId: string,
  locked: boolean,
): Project {
  const p = structuredClone(project),
    page = p.pages.find((s) => s.id === pageId);
  if (!page?.frameIds.includes(frameId)) throw Error("Кадр не найден");
  const ids = new Set(page.lockedFrameIds ?? []);
  if (locked) {
    makeCustom(page);
    ids.add(frameId);
  } else ids.delete(frameId);
  page.lockedFrameIds = [...ids];
  return p;
}
