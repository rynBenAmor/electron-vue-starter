import { app, BrowserWindow, ipcMain, net, protocol, shell } from "electron";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import {
  IPC_CHANNELS,
  isAllowedExternalUrl,
  isAllowedNavigationUrl,
  resolveSafeAssetPath,
  validateRendererLogPayload,
} from "./security.js";
import { isDev, logger } from "./utils.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_SCHEME = "app";
const APP_HOST = "bundle";
const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
const DEV_SERVER_URL =
  process.env.VITE_DEV_SERVER_URL || "http://localhost:5123";

const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

process.on("uncaughtException", (err) => {
  logger.error("Main", "Uncaught exception:", err);
});

process.on("unhandledRejection", (reason) => {
  logger.error("Main", "Unhandled promise rejection:", reason);
});

let mainWindow: BrowserWindow | null = null;

function registerAppProtocol(): void {
  const distVueDir = path.join(app.getAppPath(), "dist-vue");

  protocol.handle(APP_SCHEME, async (request) => {
    const filePath = resolveSafeAssetPath(distVueDir, request.url, APP_HOST);
    if (!filePath) {
      return new Response("Forbidden", { status: 403 });
    }

    try {
      const response = await net.fetch(pathToFileURL(filePath).toString());
      const headers = new Headers(response.headers);
      headers.set("Content-Security-Policy", PROD_CSP);
      headers.set("X-Content-Type-Options", "nosniff");

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    } catch {
      return new Response("Not Found", { status: 404 });
    }
  });
}

function createWindow(): void {
  const win = new BrowserWindow({
    width: 800,
    height: 600,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });

  mainWindow = win;

  win.once("ready-to-show", () => {
    win.show();
  });

  win.on("closed", () => {
    if (mainWindow === win) {
      mainWindow = null;
    }
  });

  const allowedOrigin = isDev() ? DEV_SERVER_URL : APP_ORIGIN;

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, navigationUrl) => {
    if (!isAllowedNavigationUrl(navigationUrl, allowedOrigin)) {
      event.preventDefault();
      logger.warn("Security", "Blocked unexpected navigation:", navigationUrl);
    }
  });

  win.webContents.on("render-process-gone", (_event, details) => {
    logger.error("Main", "Renderer process gone:", details.reason);
  });

  if (isDev()) {
    logger.warn(
      "Main",
      `Development mode detected, loading from ${DEV_SERVER_URL}`
    );
    void win.loadURL(DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    if (process.platform !== "darwin") {
      win.setMenu(null);
    }
    void win.loadURL(`${APP_ORIGIN}/index.html`);
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app
    .whenReady()
    .then(() => {
      if (!isDev()) {
        registerAppProtocol();
      }

      ipcMain.on(
        IPC_CHANNELS.LOG,
        (_event, level: unknown, message: unknown) => {
          const validated = validateRendererLogPayload(level, message);
          if (!validated) return;
          logger[validated.level]("Renderer", validated.message);
        }
      );

      createWindow();

      app.on("activate", () => {
        if (BrowserWindow.getAllWindows().length === 0) {
          createWindow();
        }
      });
    })
    .catch((err) => {
      logger.error("Main", "Failed to initialize app:", err);
      app.quit();
    });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });

  app.on("will-quit", () => {
    ipcMain.removeAllListeners(IPC_CHANNELS.LOG);
  });
}
