import { spawn } from "node:child_process";
import electron from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.join(__dirname, "..");
const tscBin = path.join(root, "node_modules", "typescript", "bin", "tsc");
const tsconfigPath = path.join(root, "src", "electron", "tsconfig.json");

/** @type {import("node:child_process").ChildProcess | null} */
let electronProcess = null;
/** @type {import("node:child_process").ChildProcess | null} */
let tscProcess = null;
/** @type {import("vite").ViteDevServer | null} */
let viteServer = null;
/** @type {import("chokidar").FSWatcher | null} */
let watcher = null;
let isRestarting = false;
let isShuttingDown = false;
let restartTimer = null;

function runInitialTSC() {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [tscBin, "--project", tsconfigPath], {
      cwd: root,
      stdio: "inherit",
    });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Initial tsc failed with exit code ${code}`));
    });
    proc.on("error", reject);
  });
}

function startTSCWatch() {
  console.log("Starting TypeScript watch...");
  tscProcess = spawn(
    process.execPath,
    [tscBin, "--project", tsconfigPath, "--watch", "--preserveWatchOutput"],
    {
      cwd: root,
      stdio: "inherit",
    }
  );
}

async function startVite() {
  viteServer = await createServer({
    configFile: path.join(root, "vite.config.js"),
    mode: "development",
  });
  await viteServer.listen();
  const devUrl =
    viteServer.resolvedUrls?.local?.[0]?.replace(/\/$/, "") ||
    "http://localhost:5123";
  console.log(`Vite server started at ${devUrl}`);
  return devUrl;
}

function startElectron(devUrl) {
  if (isShuttingDown) return;

  if (electronProcess) {
    console.log("Restarting Electron...");
    isRestarting = true;
    const prev = electronProcess;
    electronProcess = null;
    prev.once("close", () => {
      isRestarting = false;
      launchElectron(devUrl);
    });
    prev.kill();
    return;
  }

  console.log("Starting Electron...");
  launchElectron(devUrl);
}

function launchElectron(devUrl) {
  if (isShuttingDown) return;

  const child = spawn(electron, ["."], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      VITE_DEV_SERVER_URL: devUrl,
    },
  });

  electronProcess = child;

  child.on("close", (code) => {
    if (electronProcess === child) {
      electronProcess = null;
    }
    if (!isRestarting && !isShuttingDown && code === 0) {
      void shutdown(0);
    }
  });
}

function scheduleRestart(devUrl) {
  if (restartTimer) clearTimeout(restartTimer);
  restartTimer = setTimeout(() => {
    restartTimer = null;
    startElectron(devUrl);
  }, 250);
}

async function shutdown(exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  if (restartTimer) clearTimeout(restartTimer);
  if (watcher) await watcher.close().catch(() => {});
  if (viteServer) await viteServer.close().catch(() => {});
  if (tscProcess) tscProcess.kill();
  if (electronProcess) electronProcess.kill();

  process.exit(exitCode);
}

async function start() {
  await runInitialTSC();
  const devUrl = await startVite();
  startTSCWatch();
  startElectron(devUrl);

  const { watch } = await import("chokidar");
  watcher = watch(path.join(root, "dist-electron"), {
    ignoreInitial: true,
  });

  watcher.on("add", () => scheduleRestart(devUrl));
  watcher.on("change", () => scheduleRestart(devUrl));

  process.on("SIGINT", () => void shutdown(0));
  process.on("SIGTERM", () => void shutdown(0));
}

start().catch((err) => {
  console.error("Dev runner failed:", err);
  void shutdown(1);
});
