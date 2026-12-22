import type { Project, Style } from "../../shared/model";
export function selectStyle(project: Project, style: Style): Project {
  if (project.styleLocked) throw Error("STYLE_LOCKED: стиль уже зафиксирован");
  return { ...structuredClone(project), style: structuredClone(style) };
}
export function freezeStyle(project: Project): Project {
  return { ...structuredClone(project), styleLocked: true };
}
