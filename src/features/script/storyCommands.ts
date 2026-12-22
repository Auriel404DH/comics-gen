import type { Project, Story, Frame } from "../../shared/model";
export function updateStory(project: Project, patch: Partial<Story>): Project {
  const p = structuredClone(project);
  p.story = { ...p.story, ...structuredClone(patch) };
  for (const f of Object.values(p.frames)) f.prompt.sourceRevision = -1;
  return p;
}
export function updateFrameScript(
  project: Project,
  id: string,
  patch: Partial<
    Pick<
      Frame,
      "action" | "composition" | "texts" | "characterIds" | "locationIds"
    >
  >,
): Project {
  const p = structuredClone(project);
  if (!p.frames[id]) throw Error("Кадр не найден");
  Object.assign(p.frames[id], structuredClone(patch));
  p.frames[id].prompt.sourceRevision = -1;
  return p;
}
