import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import squirrelStartup from 'electron-squirrel-startup';
declare const MAIN_WINDOW_VITE_DEV_SERVER_URL:string|undefined;
declare const MAIN_WINDOW_VITE_NAME:string;
if(squirrelStartup) app.quit();
function createWindow(){
  const win=new BrowserWindow({width:1500,height:960,minWidth:1100,minHeight:720,backgroundColor:'#101116',show:false,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  win.once('ready-to-show',()=>win.show());
  if(MAIN_WINDOW_VITE_DEV_SERVER_URL) void win.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  else void win.loadFile(path.join(__dirname,`../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  win.setMenuBarVisibility(false);
}
app.whenReady().then(()=>{ipcMain.handle('app:info',()=>({version:app.getVersion()}));createWindow();});
app.on('window-all-closed',()=>app.quit());
