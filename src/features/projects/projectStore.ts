import { useSyncExternalStore } from "react";
import type { Project } from "../../shared/model";
import { createAutosave } from "./autosave";
type State = { project: Project | null; error: string; saveState: string };
let state: State = { project: null, error: "", saveState: "" };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
const autosave = createAutosave(
  async (p) => {
    await window.comics.saveProject(p);
    state = { ...state, saveState: "Всё сохранено" };
    emit();
  },
  (e) => {
    state = { ...state, error: String(e), saveState: "Не сохранено" };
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
    state = { ...state, project: next, saveState: "Сохранение…" };
    autosave.schedule(next);
    emit();
  } catch (e) {
    showError(e);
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
