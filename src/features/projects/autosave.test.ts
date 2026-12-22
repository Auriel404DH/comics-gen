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
it("saves within two seconds even during continuous edits", async () => {
  vi.useFakeTimers();
  const saved: number[] = [];
  const a = createAutosave(async (p) => {
    saved.push(p.revision);
  });
  const p = createProject();
  for (let i = 0; i < 5; i++) {
    p.revision = i;
    a.schedule(p);
    await vi.advanceTimersByTimeAsync(400);
  }
  expect(saved.length).toBeGreaterThan(0);
  await a.flush();
  vi.useRealTimers();
});
it("does not restore an older failed save over a newer queued revision", async () => {
  let rejectFirst!: (e: Error) => void;
  const writes: number[] = [];
  const a = createAutosave(async (p) => {
    writes.push(p.revision);
    if (p.revision === 1)
      await new Promise<void>((_resolve, reject) => {
        rejectFirst = reject;
      });
  });
  const p = createProject();
  p.revision = 1;
  a.schedule(p);
  const first = a.flush();
  const caught = first.catch(() => {});
  await Promise.resolve();
  await Promise.resolve();
  p.revision = 2;
  a.schedule(p);
  const second = a.flush();
  rejectFirst(Error("disk error"));
  await caught;
  await second;
  await a.flush();
  expect(writes).toEqual([1, 2]);
});
