/**
 * @torquedev/ext-otel — interface:after-call hook handler
 *
 * Thin hook wrapper for the HookBus behavior system.
 * Logs a structured JSON entry when an interface method call completes.
 */

/**
 * @param {object} ctx
 * @param {string} ctx.bundle      - The bundle name
 * @param {string} ctx.method      - The interface method name
 * @param {number} ctx.duration_ms - Elapsed time in milliseconds
 */
export default function afterCallHandler(ctx) {
  console.log('[otel] ' + JSON.stringify({
    ts: new Date().toISOString(),
    hook: 'interface:after-call',
    bundle: ctx.bundle,
    method: ctx.method,
    duration_ms: ctx.duration_ms,
  }));
}
