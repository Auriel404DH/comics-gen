import {
  solutionDescriptionSchema,
  resourceFileSchema,
  type ResourceFile,
} from "./resourceSchema";

export function combineSolutionImages(
  raw: unknown,
  images: { filename: string; dataUrl: string }[],
): ResourceFile {
  const description = solutionDescriptionSchema.parse(raw);
  if (images.length !== description.references.length)
    throw Error(`Нужно выбрать изображений: ${description.references.length}`);
  const mapped = description.references.map((reference) => {
    const matches =
      images.length === 1
        ? images
        : images.filter((image) => image.filename === reference.filename);
    if (matches.length !== 1)
      throw Error(`Не удалось однозначно найти ${reference.filename}`);
    return { id: reference.id, dataUrl: matches[0].dataUrl };
  });
  return resourceFileSchema.parse({
    schemaVersion: 1,
    kind: "solution",
    definition: description.definition,
    images: mapped,
  });
}
