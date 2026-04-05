/**
 * @torquedev/ext-otel — interface:before-call hook handler
 *
 * Thin hook wrapper for the HookBus behavior system.
 * Logs a structured JSON entry when an interface method is invoked.
 */

/**
 * @param {object} ctx
 * @param {string} ctx.bundle - The bundle name
 * @param {string} ctx.method - The interface method name
 */
export default function beforeCallHandler(ctx) {
  console.log('[otel] ' + JSON.stringify({
    ts: new Date().toISOString(),
    hook: 'interface:before-call',
    bundle: ctx.bundle,
    method: ctx.method,
  }));
}
