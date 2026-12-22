import type { Project } from "../../shared/model";
export function createAutosave(
  save: (p: Project) => Promise<void>,
  onError: (e: unknown) => void = () => {},
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let latestQueued = -1;
  let pending: Project | undefined;
  let queue = Promise.resolve();
  return {
    schedule(p: Project) {
      pending = structuredClone(p);
      clearTimeout(timer);
      timer = setTimeout(() => {
        void this.flush().catch(onError);
      }, 750);
      if (!deadline)
        deadline = setTimeout(() => {
          void this.flush().catch(onError);
        }, 2000);
    },
    async flush() {
      clearTimeout(timer);
      clearTimeout(deadline);
      deadline = undefined;
      if (pending) {
        const p = pending;
        latestQueued = p.revision;
        pending = undefined;
        queue = queue
          .catch(() => {})
          .then(() => save(p))
          .catch((e) => {
            if (!pending && p.revision >= latestQueued) pending = p;
            throw e;
          });
      }
      await queue;
    },
  };
}
