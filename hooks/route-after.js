/**
 * @torquedev/ext-otel — route:after hook handler
 *
 * Thin hook wrapper for the HookBus behavior system.
 * Logs a structured JSON entry after an HTTP route is handled.
 */

/**
 * @param {object} ctx
 * @param {string} ctx.method      - HTTP method (GET, POST, …)
 * @param {string} ctx.path        - Route path
 * @param {number} ctx.status      - HTTP status code
 * @param {number} ctx.duration_ms - Elapsed time in milliseconds
 * @param {string} ctx.request_id  - Unique request identifier
 */
export default function routeAfterHandler(ctx) {
  console.log('[otel] ' + JSON.stringify({
    ts: new Date().toISOString(),
    hook: 'route:after',
    method: ctx.method,
    path: ctx.path,
    status: ctx.status,
    duration_ms: ctx.duration_ms,
    request_id: ctx.request_id,
  }));
}
