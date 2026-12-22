export interface DesktopBridge { getAppInfo():Promise<{version:string}> }
declare global { interface Window { comics:DesktopBridge } }
