#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const apiDir = path.join(rootDir, "src", "app", "api");
const backupDir = path.join(rootDir, ".tmp-api-backup-pages");
const outDir = path.join(rootDir, "out");
const nextTypesDir = path.join(rootDir, ".next", "types");
const publicManifestPath = path.join(rootDir, "public", "manifest.json");
const nextCliPath = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");

const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || "")
  .trim()
  .replace(/\/+$/, "");
const basePath =
  rawBasePath && !rawBasePath.startsWith("/")
    ? `/${rawBasePath}`
    : rawBasePath;

function withBasePath(assetPath) {
  if (
    !assetPath ||
    !basePath ||
    assetPath.startsWith("http://") ||
    assetPath.startsWith("https://") ||
    assetPath.startsWith("blob:") ||
    assetPath.startsWith("data:")
  ) {
    return assetPath;
  }
  if (assetPath === basePath || assetPath.startsWith(`${basePath}/`)) {
    return assetPath;
  }
  return `${basePath}${assetPath.startsWith("/") ? assetPath : `/${assetPath}`}`;
}

let apiMoved = false;
let childProcess = null;
let restoring = false;

function restoreApiDir() {
  if (restoring) return;
  if (!apiMoved && !(fs.existsSync(backupDir) && !fs.existsSync(apiDir))) {
    return;
  }
  restoring = true;
  try {
    if (fs.existsSync(backupDir)) {
      if (fs.existsSync(apiDir)) {
        console.error(
          `[build:pages] Warning: both ${apiDir} and ${backupDir} exist; skipping automatic restore.`
        );
      } else {
        fs.renameSync(backupDir, apiDir);
        apiMoved = false;
        console.log("[build:pages] Restored src/app/api");
      }
    }
  } catch (err) {
    console.error("[build:pages] Failed to restore src/app/api:", err);
  } finally {
    restoring = false;
  }
}

function handleTerminationSignal(signal) {
  console.warn(`\n[build:pages] Received ${signal}, cleaning up...`);
  if (childProcess && !childProcess.killed) {
    try {
      childProcess.kill(signal);
    } catch {
      // Ignore child kill error
    }
  }
  restoreApiDir();
  process.exit(signal === "SIGINT" ? 130 : 143);
}

process.on("SIGINT", () => handleTerminationSignal("SIGINT"));
process.on("SIGTERM", () => handleTerminationSignal("SIGTERM"));
process.on("exit", () => restoreApiDir());

function writePagesArtifacts() {
  if (!fs.existsSync(outDir)) {
    throw new Error(
      "[build:pages] Expected static export directory 'out/' was not produced."
    );
  }

  // Ensure GitHub Pages serves Next.js `_next/` assets without Jekyll filtering
  const nojekyllPath = path.join(outDir, ".nojekyll");
  fs.writeFileSync(nojekyllPath, "");
  console.log("[build:pages] Wrote out/.nojekyll");

  // Write basePath-aware PWA manifest into out/manifest.json
  if (fs.existsSync(publicManifestPath)) {
    const manifestRaw = fs.readFileSync(publicManifestPath, "utf8");
    const manifest = JSON.parse(manifestRaw);

    if (typeof manifest.start_url === "string") {
      manifest.start_url = withBasePath(manifest.start_url);
    }
    if (typeof manifest.scope === "string") {
      manifest.scope = withBasePath(manifest.scope);
    }
    if (Array.isArray(manifest.icons)) {
      manifest.icons = manifest.icons.map((icon) =>
        icon && typeof icon.src === "string"
          ? { ...icon, src: withBasePath(icon.src) }
          : icon
      );
    }

    const outManifestPath = path.join(outDir, "manifest.json");
    fs.writeFileSync(
      outManifestPath,
      `${JSON.stringify(manifest, null, 2)}\n`,
      "utf8"
    );
    console.log(
      `[build:pages] Wrote out/manifest.json (basePath: ${basePath || "/"})`
    );
  }
}

function runNextBuild(env) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(nextCliPath)) {
      reject(
        new Error(
          `[build:pages] Next.js CLI not found at ${nextCliPath}. Run pnpm install first.`
        )
      );
      return;
    }

    childProcess = spawn(process.execPath, [nextCliPath, "build"], {
      cwd: rootDir,
      env,
      stdio: "inherit",
    });

    childProcess.on("error", (err) => {
      childProcess = null;
      reject(err);
    });

    childProcess.on("close", (code, signal) => {
      childProcess = null;
      if (signal) {
        reject(new Error(`[build:pages] next build terminated by ${signal}`));
      } else if (code !== 0) {
        reject(new Error(`[build:pages] next build exited with code ${code}`));
      } else {
        resolve();
      }
    });
  });
}

async function main() {
  // Recover from a previously interrupted run if backup exists without src/app/api
  if (fs.existsSync(backupDir)) {
    if (!fs.existsSync(apiDir)) {
      console.warn(
        "[build:pages] Found leftover backup folder; restoring src/app/api before starting."
      );
      fs.renameSync(backupDir, apiDir);
    } else {
      throw new Error(
        `[build:pages] Backup directory ${backupDir} already exists alongside ${apiDir}. Resolve manually before building.`
      );
    }
  }

  try {
    // Clear stale generated route types (e.g. API route types from standalone builds) & previous out/
    if (fs.existsSync(nextTypesDir)) {
      fs.rmSync(nextTypesDir, { recursive: true, force: true });
    }
    if (fs.existsSync(outDir)) {
      fs.rmSync(outDir, { recursive: true, force: true });
    }

    if (fs.existsSync(apiDir)) {
      fs.renameSync(apiDir, backupDir);
      apiMoved = true;
      console.log(
        "[build:pages] Temporarily moved src/app/api -> .tmp-api-backup-pages"
      );
    }

    const buildEnv = {
      ...process.env,
      GITHUB_PAGES: "1",
      NEXT_PUBLIC_STATIC_EXPORT: "1",
      NEXT_PUBLIC_BASE_PATH: basePath,
      NEXT_TELEMETRY_DISABLED: process.env.NEXT_TELEMETRY_DISABLED || "1",
    };

    console.log(
      `[build:pages] Starting static export build (NEXT_PUBLIC_BASE_PATH="${basePath}")`
    );

    await runNextBuild(buildEnv);
    writePagesArtifacts();
    console.log("[build:pages] GitHub Pages static build complete -> out/");
  } finally {
    restoreApiDir();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  restoreApiDir();
  process.exit(1);
});
