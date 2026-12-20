import { contextBridge, ipcRenderer } from "electron";

export type RendererLogLevel = "info" | "warn" | "error";

export interface ElectronAPI {
  sendLog: (level: RendererLogLevel, message: string) => void;
}

const ALLOWED_LEVELS = new Set<RendererLogLevel>(["info", "warn", "error"]);
const MAX_MESSAGE_LENGTH = 2000;

const api: ElectronAPI = {
  sendLog: (level, message) => {
    if (!ALLOWED_LEVELS.has(level) || typeof message !== "string") {
      return;
    }
    ipcRenderer.send("app:log", level, message.slice(0, MAX_MESSAGE_LENGTH));
  },
};

contextBridge.exposeInMainWorld("ElectronAPI", api);
