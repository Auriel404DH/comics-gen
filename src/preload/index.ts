import { contextBridge, ipcRenderer } from 'electron';
import type { DesktopBridge } from '../shared/bridge';
const bridge:DesktopBridge={getAppInfo:()=>ipcRenderer.invoke('app:info')};
contextBridge.exposeInMainWorld('comics',bridge);
