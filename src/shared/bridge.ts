import type {
  Project,
  Style,
  Asset,
  ScriptDocument,
  LayoutPreset,
} from "./model";
import type { PromptReference } from "./promptSchema";
export type ProjectCard = {
  root: string;
  id: string;
  title: string;
  status: "active" | "completed" | "archived" | "trashed";
  updatedAt: string;
  openedAt: string;
  cover?: string;
};
export type Checkpoint = { id: string; name: string; createdAt: string };
export type ScriptOwner = Pick<ProjectCard, "root" | "id" | "title" | "status">;
export type LibraryStyle = Style & { builtIn?: boolean };
export interface DesktopBridge {
  listLayoutPresets(): Promise<LayoutPreset[]>;
  saveLayoutPreset(preset: LayoutPreset): Promise<LayoutPreset>;
  inspectScript(text: string): Promise<{
    document: ScriptDocument;
    projects: ScriptOwner[];
    errors: string[];
  }>;
  createProjectFromScript(document: ScriptDocument): Promise<Project>;
  listProjects(): Promise<{ projects: ProjectCard[]; errors: string[] }>;
  openRecentProject(root: string): Promise<Project>;
  setProjectStatus(
    root: string,
    status: ProjectCard["status"] | "restore",
  ): Promise<void>;
  revealProject(): Promise<void>;
  listCheckpoints(): Promise<Checkpoint[]>;
  createCheckpoint(name: string): Promise<void>;
  restoreCheckpoint(id: string): Promise<Project>;
  getAppInfo(): Promise<{ version: string }>;
  createProject(): Promise<Project | null>;
  openProject(): Promise<Project | null>;
  saveProject(project: Project): Promise<void>;
  readScriptFile(): Promise<string | null>;
  copyText(text: string): Promise<void>;
  saveText(name: string, text: string): Promise<boolean>;
  onBeforeClose(callback: () => Promise<void>): void;
  listStyles(): Promise<LibraryStyle[]>;
  saveStyle(style: Style): Promise<void>;
  addStyleExample(style: Style): Promise<Style>;
  readStyleExample(styleId: string, assetId: string): Promise<string>;
  selectLibraryStyle(id: string): Promise<Project>;
  importImage(file?: {
    name: string;
    bytes: Uint8Array;
  }): Promise<Asset | null>;
  readAsset(
    asset: Asset,
    original?: boolean,
    editorPreview?: boolean,
  ): Promise<string>;
  saveOriginal(assetId: string): Promise<void>;
  saveBundle(
    text: string,
    assetIds: string[],
    references?: PromptReference[],
  ): Promise<void>;
  saveArchive(): Promise<void>;
  openArchive(): Promise<Project | null>;
  chooseExportDirectory(): Promise<string | null>;
  beginLoopExport(
    options: import("./loopExport").LoopExportOptions,
  ): Promise<string | null>;
  appendLoopFrame(id: string, index: number, bytes: Uint8Array): Promise<void>;
  finishLoopExport(id: string): Promise<{ path: string; bytes: number } | null>;
  cancelLoopExport(id: string): Promise<void>;
  writeExportFile(
    token: string,
    relative: string,
    bytes: Uint8Array,
    overwrite: boolean,
  ): Promise<"saved" | "skipped">;
}
declare global {
  interface Window {
    comics: DesktopBridge;
  }
}
