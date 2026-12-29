import type { ForgeConfig } from "@electron-forge/shared-types";
import { VitePlugin } from "@electron-forge/plugin-vite";
import { MakerSquirrel } from "@electron-forge/maker-squirrel";
import { MakerZIP } from "@electron-forge/maker-zip";
import checksums from "electron/checksums.json";
const config: ForgeConfig = {
  packagerConfig: {
    asar: { unpack: "**/*.{node,dll}" },
    download: { checksums },
    electronZipDir: process.env.COMIC_ELECTRON_ZIP_DIR,
    icon: "resources/app.ico",
    extraResource: ["resources", "docs/formats"],
    ignore: [
      /^\/(\.npm-cache|\.superpowers|\.git|docs|tests|test-results|playwright-report)(\/|$)/,
    ],
  },
  makers: [
    new MakerSquirrel({
      name: "ComicStudio",
      setupExe: "ComicStudio-Setup.exe",
    }),
    new MakerZIP({}, ["win32"]),
  ],
  plugins: [
    new VitePlugin({
      build: [
        {
          entry: "src/main/index.ts",
          config: "vite.main.config.ts",
          target: "main",
        },
        {
          entry: "src/preload/index.ts",
          config: "vite.preload.config.ts",
          target: "preload",
        },
      ],
      renderer: [{ name: "main_window", config: "vite.renderer.config.ts" }],
    }),
  ],
};
export default config;
