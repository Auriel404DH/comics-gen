import type { Project } from "../../shared/model";
export function createAutosave(
  save: (p: Project) => Promise<void>,
  onError: (e: unknown) => void = () => {},
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: Project | undefined;
  let queue = Promise.resolve();
  return {
    schedule(p: Project) {
      pending = structuredClone(p);
      clearTimeout(timer);
      timer = setTimeout(() => {
        void this.flush().catch(onError);
      }, 750);
    },
    async flush() {
      clearTimeout(timer);
      if (pending) {
        const p = pending;
        pending = undefined;
        queue = queue
          .catch(() => {})
          .then(() => save(p))
          .catch((e) => {
            if (!pending) pending = p;
            throw e;
          });
      }
      await queue;
    },
  };
}
