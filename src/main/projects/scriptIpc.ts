import { ipcMain } from "electron";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createProject, type ScriptDocument } from "../../shared/model";
import type { ScriptOwner } from "../../shared/bridge";
import {
  parseScript,
  createFromScript,
  validateScriptResources,
} from "../../features/script/parseScript";
import { scenarioId, usesScript } from "../../features/script/scriptIdentity";
import { comicsRoot, rememberProject } from "./projectRegistry";
import { repository, activeRoot, setActiveRoot } from "./projectSession";
import { scanProjects } from "./scanProjects";
import { scriptAssetIds } from "../../features/script/scriptResources";
import { copyAssets } from "./checkpointRepository";

function validated(text: string) {
  const parsed = parseScript(text);
  if (!parsed.ok)
    throw Error(parsed.issues.map((i) => `${i.path}: ${i.message}`).join("\n"));
  return parsed.document;
}
export async function inspectScript(text: string) {
  const document = validated(text);
  let identity = scenarioId(document);
  const { projects, errors } = await scanProjects(async (p, root) => {
    if (!usesScript(p, document)) return;
    if (
      !document.scenarioId &&
      (p.id === document.comicId ||
        p.exchange.sourceComicId === document.comicId)
    )
      identity =
        p.exchange.scenarioId ??
        p.exchange.lastAccepted?.scenarioId ??
        identity;
    return {
      root,
      id: p.id,
      title: p.story.title,
      status: p.library?.status ?? "active",
    } satisfies ScriptOwner;
  });
  return {
    document: { ...document, scenarioId: identity },
    projects,
    errors,
  };
}
export function registerScriptIpc() {
  ipcMain.handle("script:inspect", (_e, text: string) => inspectScript(text));
  ipcMain.handle("script:create-project", async (_e, input: ScriptDocument) => {
    const script = validated(JSON.stringify(input));
    // Only the references explicitly present in the script are needed by a new
    // comic; existing panel variants belong to the original project.
    const refs = scriptAssetIds(script);
    const draft = createProject();
    draft.style = structuredClone(script.style);
    let source: string | undefined;
    if (refs.size) {
      const candidates = [
        ...new Set([
          ...(activeRoot ? [activeRoot] : []),
          ...(await inspectScript(JSON.stringify(script))).projects.map(
            (p) => p.root,
          ),
        ]),
      ];
      for (const root of candidates) {
        const candidate = await repository.load(root);
        if ([...refs].every((id) => !!candidate.assets[id])) {
          draft.assets = Object.fromEntries(
            [...refs].map((id) => [id, candidate.assets[id]]),
          );
          source = root;
          break;
        }
      }
      validateScriptResources(draft, script);
    }
    const document = {
      ...script,
      scenarioId: scenarioId(script),
      comicId: draft.id,
      baseExchangeRevision: null,
      variantTextOverrides: [],
    };
    const project = createFromScript(draft, document);
    project.exchange.sourceComicId = script.comicId;
    project.library = { status: "active", updatedAt: new Date().toISOString() };
    const root = path.join(comicsRoot(), project.id);
    await mkdir(root, { recursive: true });
    if (source) await copyAssets(source, root, project);
    await repository.create(root, project);
    await rememberProject(root);
    setActiveRoot(root);
    return project;
  });
}
