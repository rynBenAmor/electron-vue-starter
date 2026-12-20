import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isAllowedExternalUrl,
  isAllowedNavigationUrl,
  resolveSafeAssetPath,
  sanitizeLogText,
  validateRendererLogPayload,
} from "../src/electron/security.js";

describe("validateRendererLogPayload", () => {
  it("accepts allowed log levels and sanitizes ANSI/control characters", () => {
    const result = validateRendererLogPayload(
      "warn",
      "\x1b[31mDanger\x1b[0m\x00 line"
    );
    expect(result).toEqual({ level: "warn", message: "Danger line" });
  });

  it("rejects prototype keys and disallowed levels", () => {
    expect(validateRendererLogPayload("__proto__", "hi")).toBeNull();
    expect(validateRendererLogPayload("constructor", "hi")).toBeNull();
    expect(validateRendererLogPayload("toString", "hi")).toBeNull();
    expect(validateRendererLogPayload("debug", "hi")).toBeNull();
    expect(validateRendererLogPayload(123, "hi")).toBeNull();
  });

  it("rejects non-string or empty-after-sanitization messages", () => {
    expect(validateRendererLogPayload("info", null)).toBeNull();
    expect(validateRendererLogPayload("info", { a: 1 })).toBeNull();
    expect(validateRendererLogPayload("info", "\x1b[31m\x00")).toBeNull();
  });

  it("clamps overly long messages", () => {
    const longMsg = "a".repeat(5000);
    expect(sanitizeLogText(longMsg).length).toBe(2000);
  });
});

describe("URL guards", () => {
  it("allows only https external URLs", () => {
    expect(isAllowedExternalUrl("https://vuejs.org/")).toBe(true);
    expect(isAllowedExternalUrl("http://example.com")).toBe(false);
    expect(isAllowedExternalUrl("file:///etc/passwd")).toBe(false);
    expect(isAllowedExternalUrl("javascript:alert(1)")).toBe(false);
    expect(isAllowedExternalUrl("not a url")).toBe(false);
  });

  it("allows only same-origin navigations", () => {
    expect(
      isAllowedNavigationUrl("app://bundle/index.html", "app://bundle")
    ).toBe(true);
    expect(
      isAllowedNavigationUrl("http://localhost:5123/about", "http://localhost:5123")
    ).toBe(true);
    expect(
      isAllowedNavigationUrl("https://evil.example/", "app://bundle")
    ).toBe(false);
    expect(
      isAllowedNavigationUrl("file:///C:/Windows/win.ini", "app://bundle")
    ).toBe(false);
  });
});

describe("resolveSafeAssetPath", () => {
  const distRoot = path.resolve("/tmp/app/dist-vue");

  it("maps root and valid asset paths inside distRoot", () => {
    expect(resolveSafeAssetPath(distRoot, "app://bundle/")).toBe(
      path.join(distRoot, "index.html")
    );
    expect(
      resolveSafeAssetPath(distRoot, "app://bundle/assets/index.js")
    ).toBe(path.join(distRoot, "assets", "index.js"));
  });

  it("blocks path traversal and foreign hosts", () => {
    expect(
      resolveSafeAssetPath(distRoot, "app://bundle/../../package.json")
    ).toBeNull();
    expect(
      resolveSafeAssetPath(distRoot, "app://bundle/%2e%2e/%2e%2e/secret")
    ).toBeNull();
    expect(
      resolveSafeAssetPath(distRoot, "app://other-host/index.html")
    ).toBeNull();
  });
});
