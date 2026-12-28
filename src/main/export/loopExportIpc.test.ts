import { afterEach, expect, it, vi } from "vitest";
import { EventEmitter } from "node:events";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const fake = vi.hoisted(() => ({
  handlers: new Map<string, (...args: any[]) => any>(),
  choose: vi.fn(),
}));
vi.mock("electron", () => ({
  ipcMain: {
    handle: (name: string, handler: (...args: any[]) => any) =>
      fake.handlers.set(name, handler),
  },
  dialog: { showSaveDialog: fake.choose },
}));
import { registerLoopExportIpc } from "./loopExportIpc";
afterEach(() => {
  fake.handlers.clear();
  fake.choose.mockReset();
  vi.unstubAllEnvs();
});
const options = { width: 4, height: 4, fps: 10, duration: 0.2 };
const owner = () =>
  Object.assign(new EventEmitter(), { isDestroyed: () => false });
async function invoke(name: string, sender: EventEmitter, ...args: unknown[]) {
  return fake.handlers.get(`loop-export:${name}`)!({ sender }, ...args);
}
it("keeps jobs owned, guards concurrent encoding, and releases canceled or destroyed sessions", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "loop-ipc-"));
  vi.stubEnv("COMIC_TEST_EXPORT_ROOT", root);
  registerLoopExportIpc();
  const sender = owner(),
    other = owner();
  try {
    const id = await invoke("begin", sender, options);
    await expect(
      invoke("frame", other, id, 0, new Uint8Array(64)),
    ).rejects.toThrow("не найден");
    for (let index = 0; index < 2; index++)
      await invoke(
        "frame",
        sender,
        id,
        index,
        new Uint8Array(64).fill(index * 100),
      );
    const finishing = invoke("finish", sender, id);
    await expect(invoke("finish", sender, id)).rejects.toThrow("уже запущено");
    await expect(invoke("begin", sender, options)).rejects.toThrow(
      "ещё завершается",
    );
    await invoke("cancel", sender, id);
    expect(await finishing).toBeNull();
    expect(await readdir(root)).toEqual([]);
    const next = await invoke("begin", sender, options);
    sender.emit("destroyed");
    await expect(
      invoke("frame", sender, next, 0, new Uint8Array(64)),
    ).rejects.toThrow("не найден");
    const last = await invoke("begin", other, options);
    await invoke("cancel", other, last);
    expect(sender.listenerCount("destroyed")).toBe(0);
    expect(other.listenerCount("destroyed")).toBe(0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
it("releases a canceled file dialog without starting a job", async () => {
  vi.stubEnv("COMIC_TEST_EXPORT_ROOT", "");
  fake.choose.mockResolvedValue({ canceled: true });
  registerLoopExportIpc();
  expect(await invoke("begin", owner(), options)).toBeNull();
  expect(await invoke("begin", owner(), options)).toBeNull();
  expect(fake.choose).toHaveBeenCalledTimes(2);
});
