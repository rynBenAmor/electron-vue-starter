import { describe, expect, it, vi } from "vitest";
import {
  installDevConsoleForwarder,
  safeSerializeArgs,
} from "../src/ui/logger.js";

describe("safeSerializeArgs", () => {
  it("handles primitives, errors, symbols, functions, and circular objects without throwing", () => {
    const circular = { name: "node" };
    circular.self = circular;

    const output = safeSerializeArgs([
      "hello",
      42,
      Symbol("tag"),
      function demo() {},
      new Error("boom"),
      circular,
    ]);

    expect(output).toContain("hello");
    expect(output).toContain("42");
    expect(output).toContain("Symbol(tag)");
    expect(output).toContain("[Function demo]");
    expect(output).toContain("boom");
    expect(output).toContain("[Circular]");
  });
});

describe("installDevConsoleForwarder", () => {
  it("calls original console methods even if sendLog throws", () => {
    const logSpy = vi.fn();
    const warnSpy = vi.fn();
    const errorSpy = vi.fn();
    const fakeConsole = { log: logSpy, warn: warnSpy, error: errorSpy };
    const failingSend = vi.fn(() => {
      throw new Error("DataCloneError");
    });

    const restore = installDevConsoleForwarder(fakeConsole, failingSend);
    expect(() => fakeConsole.log("test", { a: 1 })).not.toThrow();
    expect(logSpy).toHaveBeenCalledWith("test", { a: 1 });
    expect(failingSend).toHaveBeenCalledWith("info", 'test {"a":1}');

    restore();
    expect(fakeConsole.log).toBe(logSpy);
  });
});
