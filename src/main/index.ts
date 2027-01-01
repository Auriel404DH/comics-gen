import { registerResourceIpc } from "./catalogs/resourceIpc";
import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { mkdirSync } from "node:fs";
import squirrelStartup from "electron-squirrel-startup";
import { registerExportIpc } from "./export/exportIpc";
import { registerAssetIpc } from "./assets/assetIpc";
import { registerStyleIpc } from "./styles/styleRepository";
import { registerScriptIpc } from "./projects/scriptIpc";
import { registerLibraryIpc } from "./projects/libraryIpc";
import { registerProjectIpc } from "./projects/projectIpc";
import { isAllowedDevReload } from "./navigationPolicy";
import { registerSeriesIpc } from "./projects/seriesIpc";
import { registerContextExportIpc } from "./export/contextExportIpc";
declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string | undefined;
declare const MAIN_WINDOW_VITE_NAME: string;
if (process.env.COMIC_TEST_ROOT && !app.isPackaged) {
  const data = path.join(process.env.COMIC_TEST_ROOT, ".app-data");
  mkdirSync(data, { recursive: true });
  app.setPath("userData", data);
}
const ownsInstance = app.requestSingleInstanceLock();
if (squirrelStartup || !ownsInstance) app.quit();
app.on("second-instance", () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
  }
});
function createWindow() {
  const win = new BrowserWindow({
    width: 1500,
    height: 960,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: "#101116",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  if (!app.isPackaged)
    win.webContents.on("console-message", (event) => {
      if (event.level === "error")
        console.error(
          `[renderer] ${event.message} (${event.sourceId}:${event.lineNumber})`,
        );
    });
  win.webContents.on("will-navigate", (e) => {
    if (!isAllowedDevReload(e.url, MAIN_WINDOW_VITE_DEV_SERVER_URL))
      e.preventDefault();
  });
  win.once("ready-to-show", () => win.show());
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL)
    void win.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  else
    void win.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  win.setMenuBarVisibility(false);
  let canClose = false;
  win.on("close", (e) => {
    if (!canClose) {
      e.preventDefault();
      win.webContents.send("app:before-close");
    }
  });
  ipcMain.on("app:close-ready", () => {
    canClose = true;
    win.close();
  });
  ipcMain.on("app:close-failed", async () => {
    const { dialog } = await import("electron");
    const r = await dialog.showMessageBox(win, {
      type: "warning",
      message: "Не удалось сохранить проект",
      buttons: ["Вернуться", "Закрыть без сохранения"],
      defaultId: 0,
    });
    if (r.response === 1) {
      canClose = true;
      win.close();
    }
  });
}
if (ownsInstance && !squirrelStartup)
  app.whenReady().then(() => {
    ipcMain.handle("app:info", () => ({ version: app.getVersion() }));
    registerProjectIpc();
    registerLibraryIpc();
    registerScriptIpc();
    registerStyleIpc();
    registerResourceIpc();
    registerAssetIpc();
    registerExportIpc();
    registerSeriesIpc();
    registerContextExportIpc();
    createWindow();
  });
app.on("window-all-closed", () => app.quit());
