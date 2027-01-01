import type { ProjectContext, ContextSnapshot } from "./contextSchema";

export function buildContextUpdate(
  full: ProjectContext,
  previous: ContextSnapshot | undefined,
  current: ContextSnapshot,
): ProjectContext | null {
  if (
    !previous ||
    previous.projectId !== current.projectId ||
    previous.formatVersion !== current.formatVersion
  )
    return full;
  const changed = (key: string) =>
    previous.entities[key] !== current.entities[key];
  const deletedEntityKeys = Object.keys(previous.entities).filter(
    (key) => !(key in current.entities),
  );
  const deletedImageKeys = Object.keys(previous.images).filter(
    (key) => !(key in current.images),
  );
  const result = structuredClone(full);
  result.manifest.mode = "update";
  result.manifest.baseExportId = previous.exportId;
  for (const section of Object.keys(
    result.sections,
  ) as (keyof ProjectContext["sections"])[])
    result.sections[section] = result.sections[section].filter((entity) =>
      changed(entity.key),
    );
  result.attachments = result.attachments.filter(
    (image) => previous.images[image.key] !== current.images[image.key],
  );
  result.deletedEntityKeys = deletedEntityKeys;
  result.deletedImageKeys = deletedImageKeys;
  if (
    !Object.values(result.sections).some((entries) => entries.length) &&
    !result.attachments.length &&
    !deletedEntityKeys.length &&
    !deletedImageKeys.length &&
    previous.entities.protocol === current.entities.protocol
  )
    return null;
  return result;
}
