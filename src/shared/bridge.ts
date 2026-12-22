import type {Project} from './model';
export interface DesktopBridge {
 getAppInfo():Promise<{version:string}>;
 createProject():Promise<Project|null>;
 openProject():Promise<Project|null>;
 saveProject(project:Project):Promise<void>;
 readScriptFile():Promise<string|null>;
 copyText(text:string):Promise<void>;
 saveText(name:string,text:string):Promise<void>;
 onBeforeClose(callback:()=>Promise<void>):void;
}
declare global { interface Window { comics:DesktopBridge } }
