import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  realpath,
  readFile,
} from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { z } from "zod";
import { buildProjectContext } from "../../shared/buildProjectContext";
import { buildContextUpdate } from "../../shared/contextDiff";
import {
  contextSnapshotSchema,
  projectContextSchema,
  type ContextSnapshot,
  type ProjectContext,
  type ContextAttachment,
} from "../../shared/contextSchema";
import type { Project } from "../../shared/model";
import { scriptSchema } from "../../shared/scriptSchema";
import {
  resourceFileSchema,
  solutionDescriptionSchema,
} from "../../shared/resourceSchema";
import { pageLetteringSchema } from "../../shared/pageLettering";
import { atomicWrite } from "../projects/atomicWrite";
import { renderPageImage } from "./pageImage";
import {
  loadContextSources,
  type LoadedContextSources,
  type ContextImageSource,
} from "./contextSources";

const digest = (data: string | Buffer) =>
  createHash("sha256").update(data).digest("hex");
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, v]) => `${JSON.stringify(key)}:${canonical(v)}`)
      .join(",")}}`;
  return JSON.stringify(value) ?? "null";
}
function inside(root: string, file: string) {
  const relative = path.relative(root, file);
  return (
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}
async function imageBytes(
  source: ContextImageSource,
  attachment: ContextAttachment,
) {
  const root = await realpath(source.root);
  const file = await realpath(path.resolve(root, source.asset.path));
  if (!inside(root, file))
    throw Error(`Изображение ${attachment.assetId} за пределами хранилища`);
  return renderPageImage(file, attachment.lettering ?? {});
}
async function previousSnapshot(file: string) {
  try {
    return contextSnapshotSchema.parse(
      JSON.parse(await readFile(file, "utf8")),
    );
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code === "ENOENT" ||
      error instanceof SyntaxError ||
      error instanceof z.ZodError
    )
      return undefined;
    throw error;
  }
}
function snapshot(
  context: ProjectContext,
  images: Map<string, Buffer>,
): ContextSnapshot {
  return {
    exportId: context.manifest.exportId,
    projectId: context.manifest.projectId,
    formatVersion: 1,
    entities: Object.fromEntries([
      ...Object.values(context.sections)
        .flat()
        .map((entry) => [entry.key, digest(canonical(entry))]),
      [
        "protocol",
        digest(
          canonical({
            instructions: context.instructions,
            responseFormats: context.responseFormats,
          }),
        ),
      ],
    ]),
    images: Object.fromEntries(
      context.attachments.map((entry) => [
        entry.key,
        digest(
          Buffer.concat([
            Buffer.from(canonical(entry)),
            images.get(entry.key)!,
          ]),
        ),
      ]),
    ),
  };
}
export async function exportProjectContext(
  project: Project,
  root: string,
  parent: string,
  mode: "full" | "update",
  sources?: LoadedContextSources,
) {
  const loaded = sources ?? (await loadContextSources());
  const context = buildProjectContext(project, loaded);
  context.responseFormats = {
    script: z.toJSONSchema(scriptSchema),
    resource: z.toJSONSchema(resourceFileSchema),
    lettering: z.toJSONSchema(pageLetteringSchema),
    solutionDescription: z.toJSONSchema(solutionDescriptionSchema),
  };
  const destination = await realpath(parent);
  const forbidden = [
    path.join(root, "assets"),
    ...[...loaded.images.values()].map((source) => source.root),
  ];
  for (const folder of forbidden) {
    const resolved = await realpath(folder);
    if (inside(resolved, destination))
      throw Error("Сохраните контекст вне хранилища изображений и библиотеки");
  }
  const images = new Map<string, Buffer>();
  for (const attachment of context.attachments) {
    attachment.filename = `images/${digest(attachment.key).slice(0, 32)}.png`;
    const source =
      attachment.source === "project"
        ? { root, asset: project.assets[attachment.assetId] }
        : loaded.images.get(attachment.key);
    if (!source?.asset) throw Error(`Изображение ${attachment.key} не найдено`);
    images.set(attachment.key, await imageBytes(source, attachment));
  }
  const stateFile = path.join(root, ".context-export-state.json");
  const current = snapshot(context, images);
  const previous =
    mode === "update" ? await previousSnapshot(stateFile) : undefined;
  const output =
    mode === "update"
      ? buildContextUpdate(context, previous, current)
      : context;
  if (!output) return null;
  projectContextSchema.parse(output);
  const folder = await mkdtemp(path.join(destination, "comic-context-"));
  try {
    await mkdir(path.join(folder, "images"));
    for (const attachment of output.attachments)
      await writeFile(
        path.join(folder, attachment.filename),
        images.get(attachment.key)!,
      );
    await writeFile(
      path.join(folder, "context.json"),
      JSON.stringify(output, null, 2),
      "utf8",
    );
    await atomicWrite(stateFile, JSON.stringify(current));
    return {
      folder,
      mode: output.manifest.mode,
      exportId: output.manifest.exportId,
      imageCount: output.attachments.length,
    };
  } catch (error) {
    await rm(folder, { recursive: true, force: true });
    throw error;
  }
}
