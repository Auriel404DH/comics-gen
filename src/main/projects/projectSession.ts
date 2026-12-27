import { ProjectRepository } from "./projectRepository";
export const repository = new ProjectRepository();
export let activeRoot: string | undefined;
export function setActiveRoot(root: string) {
  activeRoot = root;
}
export function requireRoot() {
  if (!activeRoot) throw Error("Сначала откройте проект");
  return activeRoot;
}
