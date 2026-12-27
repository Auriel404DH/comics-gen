import type { Project, Rect } from "../../shared/model";
import { layoutPage } from "../pages/geometry";
export type ExportOptions = {
  scope: "all" | "page" | "frame";
  id?: string;
  height: 1920 | 3840;
  text: "both" | "with" | "without";
};
export type ExportJob = {
  filename: string;
  pageId: string;
  frameId?: string;
  region: Rect;
  includeText: boolean;
  width: number;
  height: number;
  pageHeight: 1920 | 3840;
};
export function planExport(p: Project, o: ExportOptions): ExportJob[] {
  const jobs: ExportJob[] = [],
    ratio = o.height / 1920;
  for (const [pi, page] of p.pages.entries()) {
    if (o.scope === "page" && page.id !== o.id) continue;
    const pn = `page-${String(pi + 1).padStart(2, "0")}`;
    for (const mode of o.text === "both"
      ? (["with", "without"] as const)
      : [o.text]) {
      const includeText = mode === "with",
        suffix = includeText ? "with-text" : "without-text";
      if (o.scope !== "frame")
        jobs.push({
          filename: `pages/${suffix}/${pn}.png`,
          pageId: page.id,
          region: { x: 0, y: 0, width: 1080, height: 1920 },
          includeText,
          width: 1080 * ratio,
          height: o.height,
          pageHeight: o.height,
        });
      const rects = layoutPage(page);
      for (const [fi, id] of page.frameIds.entries()) {
        if (o.scope === "frame" && id !== o.id) continue;
        const r = rects.get(id)!;
        const left = Math.round(r.x * ratio),
          top = Math.round(r.y * ratio),
          width = Math.round((r.x + r.width) * ratio) - left,
          height = Math.round((r.y + r.height) * ratio) - top;
        jobs.push({
          filename: `frames/${suffix}/${pn}-frame-${String(fi + 1).padStart(2, "0")}.png`,
          pageId: page.id,
          frameId: id,
          region: {
            x: left / ratio,
            y: top / ratio,
            width: width / ratio,
            height: height / ratio,
          },
          includeText,
          width,
          height,
          pageHeight: o.height,
        });
      }
    }
  }
  return jobs;
}
