import { contextBridge, ipcRenderer } from "electron";
import type { DesktopBridge } from "../shared/bridge";
const bridge: DesktopBridge = {
  beginLoopExport: (options) =>
    ipcRenderer.invoke("loop-export:begin", options),
  appendLoopFrame: (id, index, bytes) =>
    ipcRenderer.invoke("loop-export:frame", id, index, bytes),
  finishLoopExport: (id) => ipcRenderer.invoke("loop-export:finish", id),
  cancelLoopExport: (id) => ipcRenderer.invoke("loop-export:cancel", id),
  listLayoutPresets: () => ipcRenderer.invoke("layouts:list"),
  saveLayoutPreset: (preset) => ipcRenderer.invoke("layouts:save", preset),
  inspectScript: (text) => ipcRenderer.invoke("script:inspect", text),
  createProjectFromScript: (document) =>
    ipcRenderer.invoke("script:create-project", document),
  listProjects: () => ipcRenderer.invoke("library:list"),
  openRecentProject: (root) => ipcRenderer.invoke("library:open", root),
  setProjectStatus: (root, status) =>
    ipcRenderer.invoke("library:status", root, status),
  revealProject: () => ipcRenderer.invoke("library:reveal"),
  listCheckpoints: () => ipcRenderer.invoke("checkpoint:list"),
  createCheckpoint: (name) => ipcRenderer.invoke("checkpoint:create", name),
  restoreCheckpoint: (id) => ipcRenderer.invoke("checkpoint:restore", id),
  addStyleExample: (style) => ipcRenderer.invoke("styles:example", style),
  readStyleExample: (styleId, assetId) =>
    ipcRenderer.invoke("styles:read-example", styleId, assetId),
  chooseExportDirectory: () => ipcRenderer.invoke("export:choose"),
  writeExportFile: (token, relative, bytes, overwrite) =>
    ipcRenderer.invoke("export:write", token, relative, bytes, overwrite),
  saveArchive: () => ipcRenderer.invoke("archive:save"),
  openArchive: () => ipcRenderer.invoke("archive:open"),
  importImage: (file) => ipcRenderer.invoke("asset:import", file),
  readAsset: (a, o, small) => ipcRenderer.invoke("asset:read", a, o, small),
  saveOriginal: (id) => ipcRenderer.invoke("asset:original", id),
  saveBundle: (text, ids, references) =>
    ipcRenderer.invoke("prompt:bundle", text, ids, references),
  listStyles: () => ipcRenderer.invoke("styles:list"),
  saveStyle: (style) => ipcRenderer.invoke("styles:save", style),
  selectLibraryStyle: (id) => ipcRenderer.invoke("styles:select", id),
  getAppInfo: () => ipcRenderer.invoke("app:info"),
  createProject: () => ipcRenderer.invoke("project:create"),
  openProject: () => ipcRenderer.invoke("project:open"),
  saveProject: (p) => ipcRenderer.invoke("project:save", p),
  readScriptFile: () => ipcRenderer.invoke("script:read"),
  copyText: (text) => ipcRenderer.invoke("clipboard:write", text),
  saveText: (name, text) => ipcRenderer.invoke("text:save", name, text),
  onBeforeClose: (callback) => {
    ipcRenderer.on("app:before-close", () => {
      callback()
        .then(() => ipcRenderer.send("app:close-ready"))
        .catch(() => ipcRenderer.send("app:close-failed"));
    });
  },
};
contextBridge.exposeInMainWorld("comics", bridge);
