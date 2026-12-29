import type { Style } from "./model";
import {
  resourceFileSchema,
  requireResourceImages,
  type ResourceFile,
} from "./resourceSchema";

export type StyleRevision = {
  id: string;
  number: number;
  createdAt: string;
  note: string;
};
export function activeStyleExamples(style: Style) {
  return style.exampleAssetIds
    .filter((id) => style.referenceNotes?.[id]?.status !== "archived")
    .sort(
      (a, b) =>
        Number(style.referenceNotes?.[b]?.status === "primary") -
        Number(style.referenceNotes?.[a]?.status === "primary"),
    );
}
export function styleChanges(before: Style, after: Style) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys]
    .filter((key) => key !== "version")
    .flatMap((key) => {
      const a = before[key as keyof Style],
        b = after[key as keyof Style];
      return JSON.stringify(a) === JSON.stringify(b)
        ? []
        : [
            `${key}:\n− ${JSON.stringify(a) ?? "—"}\n+ ${JSON.stringify(b) ?? "—"}`,
          ];
    })
    .join("\n\n");
}
export function styleResourceChanges(
  before: ResourceFile,
  after: ResourceFile,
) {
  if (before.kind !== "style" || after.kind !== "style") return "";
  const previous = new Map(
    before.images.map((image) => [image.id, image.dataUrl]),
  );
  const next = new Map(after.images.map((image) => [image.id, image.dataUrl]));
  const changedImages = [
    ...new Set([...previous.keys(), ...next.keys()]),
  ].filter((id) => previous.get(id) !== next.get(id));
  return [
    styleChanges(before.definition, after.definition),
    changedImages.length
      ? `Изменённые изображения: ${changedImages.join(", ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function mergeStyleResult(
  current: ResourceFile,
  raw: unknown,
): ResourceFile {
  const incoming = resourceFileSchema.parse(raw);
  if (
    current.kind !== "style" ||
    incoming.kind !== "style" ||
    current.definition.id !== incoming.definition.id
  )
    throw Error(
      "Результат должен содержать тот же стиль и ID. Для другого стиля используй общий импорт.",
    );
  const images = new Map(current.images.map((image) => [image.id, image]));
  for (const image of incoming.images) images.set(image.id, image);
  incoming.images = requireResourceImages(incoming.definition.exampleAssetIds, [
    ...images.values(),
  ]);
  // The result is a draft for explicit review against the current version.
  incoming.definition.version = current.definition.version;
  return resourceFileSchema.parse(incoming);
}
export function styleEvolutionPrompt(file: ResourceFile, goal: string) {
  if (file.kind !== "style") throw Error("Развитие доступно для стилей");
  return `Refine this comic drawing style using the supplied JSON and reference images.\nUSER REQUEST: ${goal.trim() || "Clarify the style using the selected references without changing its identity."}\nRespect referenceNotes: primary examples have priority, take describes what to adopt, ignore what not to copy. Archived references are historical only. Do not copy characters, clothes or scenes unless explicitly requested. Do not increase detail or polish by default. Resolve contradictions explicitly; never silently blend incompatible techniques.\nReturn one valid style resource JSON with schemaVersion 1, kind style and the same definition.id and version. Keep exampleAssetIds and referenceNotes unless a change is requested. Images are supplied separately: omit the images field in your response; the app will reconnect existing images by ID. Do not invent image IDs. Only the user approves changes.\nCURRENT JSON:\n${JSON.stringify({ schemaVersion: 1, kind: "style", definition: file.definition }, null, 2)}\nACTIVE REFERENCE FILES:\n${activeStyleExamples(
    file.definition,
  )
    .map((id) => `${id}.png`)
    .join("\n")}`;
}
