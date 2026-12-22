import { it, expect, vi } from "vitest";
import { createAutosave } from "./autosave";
import { createProject } from "../../shared/model";
it("flushes latest change within two seconds and before close", async () => {
  vi.useFakeTimers();
  const saved: number[] = [];
  const a = createAutosave(async (p) => {
    saved.push(p.revision);
  });
  const p = createProject();
  a.schedule(p);
  p.revision = 1;
  a.schedule(structuredClone(p));
  await vi.advanceTimersByTimeAsync(2000);
  expect(saved).toEqual([1]);
  p.revision = 2;
  a.schedule(p);
  await a.flush();
  expect(saved).toEqual([1, 2]);
  vi.useRealTimers();
});
