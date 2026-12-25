/**
 * Vite plugin: client disconnects must not be treated as Internal Server Errors.
 * Vite `logError` otherwise broadcasts `<vite-error-overlay>` to every HMR client.
 */
import type { Plugin, ViteDevServer } from "vite";
import { isClientAbortError } from "../lib/client-abort-error.ts";

function wrapHotSend(hot: { send: (...args: unknown[]) => unknown } | undefined) {
  if (!hot || typeof hot.send !== "function") return;
  const original = hot.send.bind(hot);
  hot.send = (...args: unknown[]) => {
    const payload = args[0];
    if (
      payload &&
      typeof payload === "object" &&
      (payload as { type?: unknown }).type === "error" &&
      isClientAbortError((payload as { err?: unknown }).err)
    ) {
      return;
    }
    return original(...args);
  };
}

export function suppressClientAbortPlugin(): Plugin {
  return {
    name: "globalroots-suppress-client-abort",
    configureServer(server: ViteDevServer) {
      const logger = server.config.logger;
      const originalError = logger.error.bind(logger);
      logger.error = (msg, options) => {
        if (isClientAbortError(msg) || isClientAbortError(options?.error)) return;
        originalError(msg, options);
      };

      return () => {
        wrapHotSend(server.environments?.client?.hot);
        wrapHotSend(server.hot);
        server.middlewares.use(
          (
            err: unknown,
            _req: unknown,
            res: {
              headersSent?: boolean;
              writableEnded?: boolean;
              statusCode?: number;
              end?: () => void;
            },
            next: (err?: unknown) => void,
          ) => {
            if (!isClientAbortError(err)) {
              next(err);
              return;
            }
            if (!res.headersSent && !res.writableEnded) {
              res.statusCode = 499;
              res.end?.();
            }
          },
        );
      };
    },
  };
}
