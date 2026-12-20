export type RendererLogLevel = "info" | "warn" | "error";

export interface ElectronAPI {
  sendLog: (level: RendererLogLevel, message: string) => void;
}

declare global {
  interface Window {
    ElectronAPI?: ElectronAPI;
  }
}
