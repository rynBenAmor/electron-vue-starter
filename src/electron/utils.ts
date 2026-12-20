import { app } from "electron";

export { isDev, logger };
export type { LogLevel };

function isDev(): boolean {
  return !app.isPackaged;
}

type LogLevel = "info" | "warn" | "error" | "success" | "debug";

const ANSI_CODES = {
  reset: "\x1b[0m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
} as const;

const logger = {
  info: (label: string, ...args: unknown[]) => {
    console.log(
      `${ANSI_CODES.cyan}[${label.toUpperCase()}]${ANSI_CODES.reset}`,
      ...args
    );
  },
  warn: (label: string, ...args: unknown[]) => {
    console.warn(
      `${ANSI_CODES.yellow}[${label.toUpperCase()}]${ANSI_CODES.reset}`,
      ...args
    );
  },
  error: (label: string, ...args: unknown[]) => {
    console.error(
      `${ANSI_CODES.red}[${label.toUpperCase()}]${ANSI_CODES.reset}`,
      ...args
    );
  },
  success: (label: string, ...args: unknown[]) => {
    console.log(
      `${ANSI_CODES.green}[${label.toUpperCase()}]${ANSI_CODES.reset}`,
      ...args
    );
  },
  debug: (label: string, ...args: unknown[]) => {
    if (isDev()) {
      console.log(
        `${ANSI_CODES.magenta}[${label.toUpperCase()}]${ANSI_CODES.reset}`,
        ...args
      );
    }
  },
};
