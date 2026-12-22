import type { Project, Style, Asset } from "./model";
export interface DesktopBridge {
  getAppInfo(): Promise<{ version: string }>;
  createProject(): Promise<Project | null>;
  openProject(): Promise<Project | null>;
  saveProject(project: Project): Promise<void>;
  readScriptFile(): Promise<string | null>;
  copyText(text: string): Promise<void>;
  saveText(name: string, text: string): Promise<boolean>;
  onBeforeClose(callback: () => Promise<void>): void;
  listStyles(): Promise<Style[]>;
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
  saveBundle(text: string, assetIds: string[]): Promise<void>;
  saveArchive(): Promise<void>;
  openArchive(): Promise<Project | null>;
  chooseExportDirectory(): Promise<string | null>;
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
