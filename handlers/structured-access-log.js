/**
 * @torquedev/ext-otel — structured-access-log handler
 *
 * Produces JSON-formatted access log entries for HTTP requests.
 */

/**
 * @param {object} options
 * @param {object} [options.logger] - Logger with an `info(msg)` method; defaults to console.log
 * @returns {(ctx: object) => void} handler function
 */
export default function structuredAccessLog({ logger } = {}) {
  const log = logger?.info
    ? (entry) => logger.info(entry)
    : (entry) => console.log(entry);

  return function handler(ctx) {
    const entry = JSON.stringify({
      ts: new Date().toISOString(),
      method: ctx.method,
      path: ctx.path,
      status: ctx.statusCode,
      duration_ms: ctx.durationMs,
      request_id: ctx.requestId,
      user_id: ctx.userId,
    });

    log(entry);
  };
}
