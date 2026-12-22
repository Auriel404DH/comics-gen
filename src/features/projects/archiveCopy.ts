import { uid, type Project } from "../../shared/model";
export function independentArchiveCopy(project: Project): Project {
  const p = structuredClone(project);
  p.id = uid();
  p.revision++;
  p.exchange = { revision: 0, lastAccepted: null, lastExported: null };
  return p;
}
