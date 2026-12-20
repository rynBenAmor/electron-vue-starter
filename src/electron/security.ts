import path from "path";

export const IPC_CHANNELS = {
  LOG: "app:log",
} as const;

export const ALLOWED_RENDERER_LOG_LEVELS = new Set<
  "info" | "warn" | "error"
>(["info", "warn", "error"]);

export type RendererLogLevel = "info" | "warn" | "error";

const MAX_LOG_MESSAGE_LENGTH = 2000;
// Strip ANSI escape sequences and non-printable control chars (except \t, \n)
// eslint-disable-next-line no-control-regex
const ANSI_ESCAPE_RE = /\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g;
// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_RE = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

export function sanitizeLogText(
  input: string,
  maxLength = MAX_LOG_MESSAGE_LENGTH
): string {
  return input
    .replace(ANSI_ESCAPE_RE, "")
    .replace(CONTROL_CHAR_RE, "")
    .slice(0, maxLength);
}

export function validateRendererLogPayload(
  level: unknown,
  message: unknown
): { level: RendererLogLevel; message: string } | null {
  if (
    typeof level !== "string" ||
    !ALLOWED_RENDERER_LOG_LEVELS.has(level as RendererLogLevel)
  ) {
    return null;
  }
  if (typeof message !== "string") {
    return null;
  }
  const cleanMessage = sanitizeLogText(message);
  if (cleanMessage.length === 0) {
    return null;
  }
  return {
    level: level as RendererLogLevel,
    message: cleanMessage,
  };
}

export function isAllowedExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isAllowedNavigationUrl(
  rawUrl: string,
  allowedOrigin: string
): boolean {
  try {
    const parsed = new URL(rawUrl);
    const allowed = new URL(allowedOrigin);
    if (!allowed.host) {
      return false;
    }
    return (
      parsed.protocol === allowed.protocol && parsed.host === allowed.host
    );
  } catch {
    return false;
  }
}

export function resolveSafeAssetPath(
  distRoot: string,
  requestUrl: string,
  expectedHost = "bundle"
): string | null {
  // Reject explicit or percent-encoded dot-dot traversal segments before WHATWG URL normalizes them away
  if (/(?:^|[\\/])(?:\.|%2e){2}(?:$|[\\/])/i.test(requestUrl)) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(requestUrl);
  } catch {
    return null;
  }

  if (parsed.hostname !== expectedHost) {
    return null;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }

  if (
    decodedPath.includes("\\") ||
    /(?:^|\/)\.\.(?:$|\/)/.test(decodedPath)
  ) {
    return null;
  }

  const relativePath =
    decodedPath === "/" || decodedPath === ""
      ? "index.html"
      : decodedPath.replace(/^\/+/, "");

  const rootResolved = path.resolve(distRoot);
  const targetResolved = path.resolve(rootResolved, relativePath);

  if (
    targetResolved !== rootResolved &&
    !targetResolved.startsWith(rootResolved + path.sep)
  ) {
    return null;
  }

  return targetResolved;
}
