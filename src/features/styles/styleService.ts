import type { Project, Style } from "../../shared/model";
import { uid } from "../../shared/model";
export function createStyleCopy(style: Style): Style {
  return {
    ...structuredClone(style),
    id: uid(),
    name: `${style.name} (копия)`,
  };
}
export function selectStyle(project: Project, style: Style): Project {
  if (project.styleLocked) throw Error("STYLE_LOCKED: стиль уже зафиксирован");
  return { ...structuredClone(project), style: structuredClone(style) };
}
export function freezeStyle(project: Project): Project {
  return { ...structuredClone(project), styleLocked: true };
}
