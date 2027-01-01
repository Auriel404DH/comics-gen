import path from "node:path";
import { lstat, rename } from "node:fs/promises";
import { comicsRoot, relocateProject } from "./projectRegistry";

export function projectFolderName(title: string, id: string) {
  const name = title
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .replace(/[. ]+$/, "");
  return `${name || "Без названия"} (${id.slice(0, 8)})`;
}

export function isProjectFolderName(name: string, id: string) {
  return name === id || name.endsWith(` (${id.slice(0, 8)})`);
}

export async function renameProjectFolder(
  root: string,
  title: string,
  id: string,
) {
  if (
    path.dirname(path.resolve(root)) !== path.resolve(comicsRoot()) ||
    !isProjectFolderName(path.basename(root), id)
  )
    return root;
  if ((await lstat(root)).isSymbolicLink()) return root;
  const destination = path.join(
    path.dirname(root),
    projectFolderName(title, id),
  );
  if (destination === root) return root;
  if (
    process.platform === "win32" &&
    destination.toLowerCase() === root.toLowerCase()
  )
    return root;
  try {
    await lstat(destination);
    throw Error("Папка с таким названием уже существует");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  await rename(root, destination);
  try {
    await relocateProject(root, destination);
  } catch (error) {
    await rename(destination, root);
    throw error;
  }
  return destination;
}
