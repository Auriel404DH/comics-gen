import { useSyncExternalStore } from "react";
import type { Project } from "../../shared/model";
import { createAutosave } from "./autosave";
import { projectSchema } from "../../shared/projectSchema";
type State = { project: Project | null; error: string; saveState: string };
let state: State = { project: null, error: "", saveState: "" };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
const autosave = createAutosave(
  async (p) => {
    await window.comics.saveProject(p);
    state = {
      ...state,
      saveState:
        state.project?.id === p.id && state.project.revision <= p.revision
          ? "Всё сохранено"
          : state.saveState,
    };
    emit();
  },
  (e) => {
    state = { ...state, error: String(e), saveState: "Ошибка сохранения" };
    emit();
  },
);
export function setProject(project: Project | null) {
  state = { project, error: "", saveState: project ? "Всё сохранено" : "" };
  emit();
}
export function changeProject(update: (p: Project) => Project) {
  if (!state.project) return;
  try {
    const next = update(structuredClone(state.project));
    next.revision = state.project.revision + 1;
    next.library = {
      ...next.library,
      status: next.library?.status ?? "active",
      updatedAt: new Date().toISOString(),
    };
    const validated = projectSchema.parse(next);
    state = { ...state, project: validated, saveState: "Сохраняется…" };
    autosave.schedule(validated);
    emit();
    return true;
  } catch (e) {
    showError(e);
    return false;
  }
}
export function showError(e: unknown) {
  state = { ...state, error: e instanceof Error ? e.message : String(e) };
  emit();
}
export function clearError() {
  state = { ...state, error: "" };
  emit();
}
export function useProject() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}
export const flushProject = () => autosave.flush();
