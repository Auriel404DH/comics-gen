import type { LibraryItem, ResourceFile, ResourceKind } from "./resourceSchema";
import type { Project, Style, Asset, Idea, ScriptDocument } from "./model";
import type { StyleRevision } from "./styleEvolution";
import type { ComicSeries } from "./publicationSchema";
import type { SolutionRevision } from "./solutionHistory";
import type {
  ResourceTarget,
  ResourceComparison,
  ResourceUpdate,
} from "./libraryResources";
export type ProjectCard = {
  root: string;
  id: string;
  title: string;
  status: "active" | "completed" | "archived" | "trashed";
  updatedAt: string;
  openedAt: string;
  cover?: string;
};
export type ScriptOwner = Pick<ProjectCard, "root" | "id" | "title" | "status">;
export type LibraryStyle = Style & { builtIn?: boolean };
export interface DesktopBridge {
  exportContext(mode: "full" | "update"): Promise<
    | { status: "cancelled" }
    | { status: "unchanged" }
    | { status: "exported"; folder: string; mode: "full" | "update"; exportId: string; imageCount: number; openError?: string }
  >;
  compareProjectResource(target: ResourceTarget): Promise<ResourceComparison>;
  updateProjectResource(update: ResourceUpdate): Promise<Project>;
  listSeries(): Promise<ComicSeries[]>;
  saveSeries(series: ComicSeries): Promise<ComicSeries>;
  exportPublicationImages(): Promise<string | null>;
  exportPageImage(pageId: string): Promise<boolean>;
  listSolutionHistory(id: string): Promise<SolutionRevision[]>;
  readSolutionVersion(id: string, versionId: string): Promise<ResourceFile>;
  selectLibrarySolution(id: string, pageId: string): Promise<Project>;
  listResources(kind: ResourceKind): Promise<LibraryItem[]>;
  readResource(kind: ResourceKind, id: string): Promise<ResourceFile>;
  saveResource(
    file: ResourceFile,
    originalId?: string,
    note?: string,
  ): Promise<ResourceFile | null>;
  importResource(kind: ResourceKind): Promise<ResourceFile | null>;
  exportResource(kind: ResourceKind, id: string): Promise<boolean>;
  deleteResource(kind: ResourceKind, id: string): Promise<boolean>;
  addResourceExample(
    file: ResourceFile,
    variantId?: string,
  ): Promise<ResourceFile>;
  exportCharacterVariant(
    file: ResourceFile,
    variantId: string,
  ): Promise<boolean>;
  importCharacterVariant(
    file: ResourceFile,
    variantId: string,
  ): Promise<ResourceFile | null>;
  deleteCharacterVariant(
    file: ResourceFile,
    variantId: string,
  ): Promise<ResourceFile | null>;
  listStyleHistory(id: string): Promise<StyleRevision[]>;
  readStyleVersion(id: string, versionId: string): Promise<ResourceFile>;
  restoreStyleVersion(
    id: string,
    versionId: string,
  ): Promise<ResourceFile | null>;
  exportStyleEvolution(file: ResourceFile, goal: string): Promise<boolean>;
  importStyleEvolution(file: ResourceFile): Promise<ResourceFile | null>;
  selectLibraryCharacter(id: string, targetId?: string): Promise<Project>;

  listProjects(): Promise<{ projects: ProjectCard[]; errors: string[] }>;
  emptyTrash(): Promise<{ deleted: number; errors: string[] }>;
  openRecentProject(root: string): Promise<Project>;
  setProjectStatus(
    root: string,
    status: ProjectCard["status"] | "restore",
  ): Promise<void>;
  revealProject(root?: string): Promise<void>;
  createProject(): Promise<Project | null>;
  openProject(): Promise<Project | null>;
  saveProject(project: Project): Promise<void>;
  listIdeas(): Promise<Idea[]>;
  saveIdea(idea: Idea): Promise<void>;
  inspectScript(text: string): Promise<{
    document: ScriptDocument;
    projects: ScriptOwner[];
    errors: string[];
  }>;
  readScriptFile(): Promise<string | null>;
  copyText(text: string): Promise<void>;
  exportProjectStyle(): Promise<void>;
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
  importImages(): Promise<Asset[]>;
  readAsset(
    asset: Asset,
    original?: boolean,
    editorPreview?: boolean,
  ): Promise<string>;
  saveOriginal(assetId: string): Promise<void>;
  saveBundle(text: string, assetIds: string[]): Promise<void>;
  exportVideo(speed: number): Promise<string | null>;
  cancelVideo(): Promise<void>;
}
declare global {
  interface Window {
    comics: DesktopBridge;
  }
}
