import { test, expect, chromium } from "@playwright/test";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { createServer } from "node:net";
import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

test("npm start renders the editor through the live Vite server", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "comic-dev-start-"));
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as { port: number }).port;
  await new Promise<void>((resolve) => server.close(() => resolve()));
  const child = spawn(
    process.execPath,
    [
      path.resolve("node_modules/@electron-forge/cli/dist/electron-forge.js"),
      "start",
      "--",
      `--remote-debugging-port=${port}`,
    ],
    {
      cwd: process.cwd(),
      env: { ...process.env, COMIC_TEST_ROOT: root },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let log = "";
  child.stdout.on("data", (data) => {
    log += String(data);
  });
  child.stderr.on("data", (data) => {
    log += String(data);
  });
  let browser: Awaited<ReturnType<typeof chromium.connectOverCDP>> | undefined;
  const errors: string[] = [];
  try {
    await expect
      .poll(
        async () => {
          try {
            return (await fetch(`http://127.0.0.1:${port}/json/version`))
              .status;
          } catch {
            return 0;
          }
        },
        {
          timeout: 35000,
          message: "Electron remote debugging endpoint should become available",
        },
      )
      .toBe(200);
    browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
    const context = browser.contexts()[0];
    await expect.poll(() => context.pages().length).toBeGreaterThan(0);
    const page = context.pages()[0];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await expect(
      page.getByRole("navigation", { name: "Страницы и кадры" }),
      `Live renderer errors: ${errors.join("\n")}`,
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByRole("button", { name: "＋ Создать комикс", exact: true }),
    ).toBeVisible();
    expect(new URL(page.url()).protocol).toBe("http:");
    expect(await page.evaluate(() => typeof window.comics.getAppInfo)).toBe(
      "function",
    );
    await Promise.all([
      page.waitForEvent("load"),
      page.evaluate(() => location.reload()),
    ]);
    await expect(
      page.getByRole("navigation", { name: "Страницы и кадры" }),
    ).toBeVisible();
    await mkdir("test-results", { recursive: true });
    await page.screenshot({ path: "test-results/dev-start.png" });
    const editorUrl = page.url();
    await page.evaluate(() =>
      location.assign("http://127.0.0.1:39999/not-editor"),
    );
    await expect.poll(() => page.evaluate(() => location.href)).toBe(editorUrl);
    // Electron cancels navigation before commit; CDP may keep a provisional
    // navigation pending. Inspect the still-visible document directly.
    expect(
      await page.evaluate(() => {
        const button = [...document.querySelectorAll("button")].find(
          (b) => b.textContent?.trim() === "＋ Создать комикс",
        );
        return (
          !!button &&
          button.getBoundingClientRect().width > 0 &&
          button.getBoundingClientRect().height > 0
        );
      }),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await mkdir("test-results", { recursive: true });
    await writeFile(
      "test-results/dev-start.log",
      `${log}\nRENDERER ERRORS:\n${errors.join("\n")}`,
    );
    if (browser) {
      try {
        const page = browser.contexts()[0]?.pages()[0];
        if (page?.url())
          await page.screenshot({ path: "test-results/dev-start.png" });
      } catch {}
      try {
        await browser.close();
      } catch {}
    }
    if (child.pid) {
      try {
        await promisify(execFile)(
          "taskkill.exe",
          ["/pid", String(child.pid), "/t", "/f"],
          { windowsHide: true },
        );
      } catch {}
    }
    await rm(root, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    });
  }
});
