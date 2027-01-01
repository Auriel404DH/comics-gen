import { beforeEach, expect, it, vi } from "vitest";
const fake = vi.hoisted(() => ({
  handler: undefined as
    undefined | ((event: unknown, mode: unknown) => Promise<unknown>),
  cancelled: false,
  openError: "",
  root: "project",
  export: vi.fn(),
  load: vi.fn(),
  open: vi.fn(),
}));
vi.mock("electron", () => ({
  ipcMain: {
    handle: (_name: string, handler: typeof fake.handler) => {
      fake.handler = handler;
    },
  },
  dialog: {
    showOpenDialog: async () => ({
      canceled: fake.cancelled,
      filePaths: ["destination"],
    }),
  },
  shell: {
    openPath: (folder: string) => {
      fake.open(folder);
      return fake.openError;
    },
  },
}));
vi.mock("../projects/projectSession", () => ({
  requireRoot: () => fake.root,
  repository: { load: fake.load },
}));
vi.mock("./contextExport", () => ({ exportProjectContext: fake.export }));
import { registerContextExportIpc } from "./contextExportIpc";
beforeEach(() => {
  vi.clearAllMocks();
  fake.cancelled = false;
  fake.openError = "";
  fake.load.mockResolvedValue({ id: "comic" });
  fake.export.mockResolvedValue({
    folder: "bundle",
    mode: "full",
    exportId: "one",
    imageCount: 2,
  });
  registerContextExportIpc();
});
it("does not export or open a folder on cancellation", async () => {
  fake.cancelled = true;
  expect(await fake.handler!(null, "full")).toEqual({ status: "cancelled" });
  expect(fake.export).not.toHaveBeenCalled();
});
it("reports a saved package even if opening its folder fails", async () => {
  fake.openError = "access denied";
  expect(await fake.handler!(null, "full")).toMatchObject({
    status: "exported",
    folder: "bundle",
    openError: "access denied",
  });
});
it("reports unchanged state without opening a folder and rejects invalid modes", async () => {
  fake.export.mockResolvedValue(null);
  expect(await fake.handler!(null, "update")).toEqual({ status: "unchanged" });
  expect(fake.open).not.toHaveBeenCalled();
  await expect(fake.handler!(null, "invalid")).rejects.toThrow();
});
