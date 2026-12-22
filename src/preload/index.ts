import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from '../shared/bridge';
const bridge:DesktopBridge={getAppInfo:()=>ipcRenderer.invoke('app:info'),createProject:()=>ipcRenderer.invoke('project:create'),openProject:()=>ipcRenderer.invoke('project:open'),saveProject:p=>ipcRenderer.invoke('project:save',p),readScriptFile:()=>ipcRenderer.invoke('script:read'),copyText:text=>ipcRenderer.invoke('clipboard:write',text),saveText:(name,text)=>ipcRenderer.invoke('text:save',name,text),onBeforeClose:callback=>{ipcRenderer.on('app:before-close',()=>{callback().then(()=>ipcRenderer.send('app:close-ready')).catch(()=>ipcRenderer.send('app:close-failed'));});}};
contextBridge.exposeInMainWorld('comics',bridge);
