import { ipcMain } from "electron";
import { createHash, randomUUID } from "node:crypto";
import { readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  resourceFileSchema,
  type ResourceFile,
} from "../../shared/resourceSchema";
import {
  projectResource,
  resourceTargetSchema,
  resourceUpdateSchema,
  type ResourceTarget,
  type ResourceComparison,
  type ResourceUpdate,
} from "../../shared/libraryResources";
import { characterAssetIds } from "../../shared/characterVariants";
import { projectSchema } from "../../shared/projectSchema";
import type { Project } from "../../shared/model";
import { repository, requireRoot } from "../projects/projectSession";
import { encodeReference, readResource } from "./resourceTransfer";
import { listStyleEntries } from "../styles/styleRepository";
import { listCharacterEntries } from "./characterRepository";
import { listSolutionEntries } from "./solutionRepository";

const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const idsFor = (file: ResourceFile) => {
  if (file.kind === "style") return file.definition.exampleAssetIds;
  if (file.kind === "character") return characterAssetIds(file.definition);
  return file.definition.referenceAssetIds;
};
function remap(file: ResourceFile, ids: Map<string, string>) {
  const copy = structuredClone(file);
  const replace = (id: string) => ids.get(id) ?? id;
  if (copy.kind === "style") {
    copy.definition.exampleAssetIds =
      copy.definition.exampleAssetIds.map(replace);
    if (copy.definition.referenceNotes)
      copy.definition.referenceNotes = Object.fromEntries(
        Object.entries(copy.definition.referenceNotes).map(([id, note]) => [
          replace(id),
          note,
        ]),
      );
  } else {
    copy.definition.referenceAssetIds =
      copy.definition.referenceAssetIds.map(replace);
    if (copy.kind === "character")
      for (const variant of copy.definition.styleVariants ?? [])
        variant.referenceAssetIds = variant.referenceAssetIds.map(replace);
  }
  return copy;
}
function comparable(file: ResourceFile) {
  const ids = new Map(
    file.images.map((image) => [image.id, digest(image.dataUrl)]),
  );
  const {
    id: _id,
    version: _version,
    ...definition
  } = remap(file, ids).definition as ResourceFile["definition"] & {
    version?: unknown;
  };
  const result: Record<string, unknown> = definition;
  if (file.kind === "style") {
    result.references = {
      exampleAssetIds: result.exampleAssetIds,
      referenceNotes: result.referenceNotes,
    };
    delete result.exampleAssetIds;
    delete result.referenceNotes;
  }
  return result;
}
function stable(value: unknown): string {
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}
const signature = (file: ResourceFile) =>
  digest(
    stable({
      definition: comparable(file),
      version:
        "version" in file.definition ? file.definition.version : undefined,
    }),
  );
async function currentFile(p: Project, target: ResourceTarget, root: string) {
  const file = projectResource(p, target);
  for (const id of idsFor(file)) {
    const asset = p.assets[id];
    if (!asset) throw Error("Референс комикса не найден");
    file.images.push({
      id,
      dataUrl: await encodeReference(
        await readFile(path.join(root, asset.path)),
      ),
    });
  }
  return resourceFileSchema.parse(file);
}
async function exists(target: ResourceTarget) {
  if (target.kind === "style")
    return (await listStyleEntries()).some(
      (e) => e.style.id === target.sourceId,
    );
  if (target.kind === "character")
    return (await listCharacterEntries()).some(
      (e) => e.character.id === target.sourceId,
    );
  return (await listSolutionEntries()).some(
    (e) => e.solution.id === target.sourceId,
  );
}
export async function compareProjectResource(
  raw: ResourceTarget,
): Promise<ResourceComparison> {
  const target = resourceTargetSchema.parse(raw);
  if (target.kind !== "character" && target.sourceId !== target.id)
    throw Error("Сравнивайте ресурс с той же карточкой библиотеки");
  const root = requireRoot(),
    p = await repository.load(root);
  const current = await currentFile(p, target, root);
  const result: ResourceComparison = {
    target,
    current,
    fields: [],
    currentSignature: signature(current),
    revision: p.revision,
  };
  if (!(await exists(target))) return { ...result, missing: true };
  const latest = await readResource(target.kind, target.sourceId);
  const a = comparable(current),
    b = comparable(latest);
  const fields = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    (key) =>
      stable(a[key as keyof typeof a]) !== stable(b[key as keyof typeof b]),
  );
  return { ...result, latest, fields, librarySignature: signature(latest) };
}
function assignResource(
  p: Project,
  target: ResourceTarget,
  file: ResourceFile,
) {
  if (file.kind === "style") p.style = file.definition;
  if (file.kind === "character") {
    p.characterDesigns = {
      ...p.characterDesigns,
      [target.id]: file.definition,
    };
    p.characterLibraryIds = {
      ...p.characterLibraryIds,
      [target.id]: target.sourceId,
    };
    // Narrative text and approved reference images remain explicit editorial choices.
  }
  if (file.kind === "solution") {
    const visual = [...p.pages, ...(p.cover ? [p.cover] : [])].find(
      (v) => v.id === target.visualId,
    )!;
    visual.visualSolutions = visual.visualSolutions!.map((s) =>
      s.id === target.id ? file.definition : s,
    );
  }
}
function selectedFile(comparison: ResourceComparison, fields: string[]) {
  const latest = comparison.latest!;
  const replacements = new Map(
    latest.images.map((image) => [
      image.id,
      comparison.current.images.find(
        (current) => current.dataUrl === image.dataUrl,
      )?.id ?? randomUUID(),
    ]),
  );
  const incoming = remap(latest, replacements);
  const definition: Record<string, unknown> = structuredClone(
    comparison.current.definition,
  );
  for (const key of fields) {
    if (key === "references" && incoming.kind === "style") {
      definition.exampleAssetIds = incoming.definition.exampleAssetIds;
      if (incoming.definition.referenceNotes)
        definition.referenceNotes = incoming.definition.referenceNotes;
      else delete definition.referenceNotes;
      continue;
    }
    const value = incoming.definition[key as keyof typeof incoming.definition];
    if (value === undefined) delete definition[key];
    else definition[key] = value;
  }
  // A partial merge must never claim to be an exact library revision.
  if (fields.length) delete definition.version;
  const images = [
    ...new Map(
      [
        ...comparison.current.images,
        ...latest.images.map((image) => ({
          ...image,
          id: replacements.get(image.id)!,
        })),
      ].map((image) => [image.id, image]),
    ).values(),
  ];
  const parsed = resourceFileSchema.parse({
    ...comparison.current,
    definition,
    images: [],
  });
  const used = new Set(idsFor(parsed));
  const file = resourceFileSchema.parse({
    ...parsed,
    images: images.filter((image) => used.has(image.id)),
  });
  if (
    stable(comparable(file)) === stable(comparable(latest)) &&
    "version" in latest.definition
  )
    Object.assign(file.definition, { version: latest.definition.version });
  return {
    file,
    newIds: new Set(
      [...replacements.values()].filter(
        (id) => !comparison.current.images.some((image) => image.id === id),
      ),
    ),
  };
}
async function applyUpdate(raw: ResourceUpdate) {
  const request = resourceUpdateSchema.parse(raw);
  const comparison = await compareProjectResource(request.target);
  if (
    comparison.missing ||
    comparison.revision !== request.revision ||
    comparison.currentSignature !== request.currentSignature ||
    comparison.librarySignature !== request.librarySignature
  )
    throw Error("Комикс или библиотека изменились. Сравните версии заново.");
  if (request.fields.some((field) => !comparison.fields.includes(field)))
    throw Error("Поле обновления не найдено");
  const root = requireRoot(),
    p = await repository.load(root);
  if (p.revision !== request.revision)
    throw Error("Комикс изменился. Сравните версии заново.");
  const { file, newIds } = selectedFile(comparison, request.fields);
  const created: string[] = [];
  try {
    for (const id of idsFor(file).filter((id) => newIds.has(id))) {
      const image = file.images.find((image) => image.id === id)!;
      const bytes = Buffer.from(image.dataUrl.split(",")[1], "base64");
      const asset = {
        id,
        path: `assets/${id}.png`,
        mime: "image/png",
        width: 1,
        height: 1,
      };
      const metadata = await sharp(bytes).metadata();
      asset.width = metadata.width!;
      asset.height = metadata.height!;
      const destination = path.join(root, asset.path);
      await writeFile(destination, bytes, { flag: "wx" });
      created.push(destination);
      p.assets[id] = asset;
    }
    assignResource(p, request.target, file);
    p.revision++;
    const validated = projectSchema.parse(p);
    await repository.save(root, validated);
    return validated;
  } catch (error) {
    await Promise.all(created.map((file) => unlink(file).catch(() => {})));
    throw error;
  }
}
let queue: Promise<unknown> = Promise.resolve();
export function updateProjectResource(raw: ResourceUpdate): Promise<Project> {
  const work = queue.catch(() => {}).then(() => applyUpdate(raw));
  queue = work;
  return work;
}
export function registerProjectResourceIpc() {
  ipcMain.handle("project-resources:compare", (_e, target) =>
    compareProjectResource(target),
  );
  ipcMain.handle("project-resources:update", (_e, update) =>
    updateProjectResource(update),
  );
}
