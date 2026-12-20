export function safeSerializeArgs(args) {
  return args
    .map((arg) => {
      if (typeof arg === "string") return arg;
      if (arg instanceof Error) return arg.stack || `${arg.name}: ${arg.message}`;
      if (typeof arg === "symbol") return arg.toString();
      if (typeof arg === "function") return `[Function ${arg.name || "anonymous"}]`;
      if (arg === null || arg === undefined || typeof arg !== "object") {
        return String(arg);
      }
      try {
        const seen = new WeakSet();
        return JSON.stringify(arg, (_key, value) => {
          if (typeof value === "object" && value !== null) {
            if (seen.has(value)) return "[Circular]";
            seen.add(value);
          }
          if (typeof value === "bigint") return value.toString();
          return value;
        });
      } catch {
        return Object.prototype.toString.call(arg);
      }
    })
    .join(" ");
}

export function installDevConsoleForwarder(targetConsole, sendLog) {
  if (!sendLog) return () => {};

  const originals = {
    log: targetConsole.log,
    warn: targetConsole.warn,
    error: targetConsole.error,
  };

  const forward = (level, originalFn) => (...args) => {
    originalFn.apply(targetConsole, args);
    try {
      sendLog(level, safeSerializeArgs(args));
    } catch {
      // Never let IPC forwarding break renderer logging
    }
  };

  targetConsole.log = forward("info", originals.log);
  targetConsole.warn = forward("warn", originals.warn);
  targetConsole.error = forward("error", originals.error);

  return () => {
    targetConsole.log = originals.log;
    targetConsole.warn = originals.warn;
    targetConsole.error = originals.error;
  };
}
