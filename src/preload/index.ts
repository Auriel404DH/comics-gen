import { contextBridge, ipcRenderer } from "electron";
import type { DesktopBridge } from "../shared/bridge";
const bridge: DesktopBridge = {
  exportContext: (mode) => ipcRenderer.invoke("context:export", mode),
  compareProjectResource: (target) =>
    ipcRenderer.invoke("project-resources:compare", target),
  updateProjectResource: (update) =>
    ipcRenderer.invoke("project-resources:update", update),
  listSeries: () => ipcRenderer.invoke("series:list"),
  saveSeries: (series) => ipcRenderer.invoke("series:save", series),
  exportPublicationImages: () =>
    ipcRenderer.invoke("publication:export-images"),
  exportPageImage: (pageId) => ipcRenderer.invoke("page:export-image", pageId),
  listSolutionHistory: (id) => ipcRenderer.invoke("solutions:history", id),
  readSolutionVersion: (id, versionId) =>
    ipcRenderer.invoke("solutions:read-version", id, versionId),
  selectLibrarySolution: (id, pageId) =>
    ipcRenderer.invoke("solutions:select", id, pageId),
  listResources: (kind) => ipcRenderer.invoke("resources:list", kind),
  readResource: (kind, id) => ipcRenderer.invoke("resources:read", kind, id),
  saveResource: (file, originalId, note) =>
    ipcRenderer.invoke("resources:save", file, originalId, note),
  listStyleHistory: (id) => ipcRenderer.invoke("styles:history", id),
  readStyleVersion: (id, versionId) =>
    ipcRenderer.invoke("styles:read-version", id, versionId),
  restoreStyleVersion: (id, versionId) =>
    ipcRenderer.invoke("styles:restore-version", id, versionId),
  exportStyleEvolution: (file, goal) =>
    ipcRenderer.invoke("styles:evolution-export", file, goal),
  importStyleEvolution: (file) =>
    ipcRenderer.invoke("styles:evolution-import", file),
  importResource: (kind) => ipcRenderer.invoke("resources:import", kind),
  exportResource: (kind, id) =>
    ipcRenderer.invoke("resources:export", kind, id),
  deleteResource: (kind, id) =>
    ipcRenderer.invoke("resources:delete", kind, id),
  addResourceExample: (file, variantId) =>
    ipcRenderer.invoke("resources:example", file, variantId),
  exportCharacterVariant: (file, variantId) =>
    ipcRenderer.invoke("characters:variant-export", file, variantId),
  importCharacterVariant: (file, variantId) =>
    ipcRenderer.invoke("characters:variant-import", file, variantId),
  deleteCharacterVariant: (file, variantId) =>
    ipcRenderer.invoke("characters:variant-delete", file, variantId),
  selectLibraryCharacter: (id, targetId) =>
    ipcRenderer.invoke("characters:select", id, targetId),
  listProjects: () => ipcRenderer.invoke("library:list"),
  emptyTrash: () => ipcRenderer.invoke("library:empty-trash"),
  openRecentProject: (root) => ipcRenderer.invoke("library:open", root),
  setProjectStatus: (root, status) =>
    ipcRenderer.invoke("library:status", root, status),
  revealProject: (root) => ipcRenderer.invoke("library:reveal", root),
  createProject: () => ipcRenderer.invoke("project:create"),
  openProject: () => ipcRenderer.invoke("project:open"),
  saveProject: (p) => ipcRenderer.invoke("project:save", p),
  listIdeas: () => ipcRenderer.invoke("ideas:list"),
  saveIdea: (idea) => ipcRenderer.invoke("ideas:save", idea),
  inspectScript: (text) => ipcRenderer.invoke("script:inspect", text),
  readScriptFile: () => ipcRenderer.invoke("script:read"),
  copyText: (text) => ipcRenderer.invoke("clipboard:write", text),
  exportProjectStyle: () => ipcRenderer.invoke("prompt:export-style"),
  saveText: (name, text) => ipcRenderer.invoke("text:save", name, text),
  listStyles: () => ipcRenderer.invoke("styles:list"),
  saveStyle: (style) => ipcRenderer.invoke("styles:save", style),
  addStyleExample: (style) => ipcRenderer.invoke("styles:example", style),
  readStyleExample: (style, id) =>
    ipcRenderer.invoke("styles:read-example", style, id),
  selectLibraryStyle: (id) => ipcRenderer.invoke("styles:select", id),
  importImage: (file) => ipcRenderer.invoke("asset:import", file),
  importImages: () => ipcRenderer.invoke("asset:import-many"),
  readAsset: (a, o, small) => ipcRenderer.invoke("asset:read", a, o, small),
  saveOriginal: (id) => ipcRenderer.invoke("asset:original", id),
  saveBundle: (text, ids) => ipcRenderer.invoke("prompt:bundle", text, ids),
  exportVideo: (speed) => ipcRenderer.invoke("video:export", speed),
  cancelVideo: () => ipcRenderer.invoke("video:cancel"),
  onBeforeClose: (callback) => {
    ipcRenderer.removeAllListeners("app:before-close");
    ipcRenderer.on("app:before-close", () => {
      callback()
        .then(() => ipcRenderer.send("app:close-ready"))
        .catch(() => ipcRenderer.send("app:close-failed"));
    });
  },
};
contextBridge.exposeInMainWorld("comics", bridge);
