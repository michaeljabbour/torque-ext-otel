/**
 * @torquedev/ext-otel — span-on-interface-call handler
 *
 * Creates OpenTelemetry spans around Torque interface method calls.
 */

/**
 * Build a stable key for the active-span map.
 * Uses bundle + method + requestId so concurrent calls don't collide.
 */
function spanKey(ctx) {
  return `${ctx.bundle}:${ctx.method}:${ctx.requestId ?? 'default'}`;
}

/**
 * Factory: returns a lifecycle object bound to the given tracer.
 * Each instance gets its own activeSpans Map to prevent cross-instance contamination.
 *
 * @param {object} options
 * @param {object} options.tracer - OpenTelemetry-compatible tracer instance
 * @returns {{ beforeCall, afterCall, errorCall }}
 */
function create({ tracer }) {
  // Per-instance span storage — not shared across create() calls
  const activeSpans = new Map();

  return {
    beforeCall(ctx) {
      const spanName = `interface:${ctx.bundle}.${ctx.method}`;
      const span = tracer.startSpan(spanName);
      span.setAttribute('torque.bundle', ctx.bundle);
      span.setAttribute('torque.interface', ctx.method);
      activeSpans.set(spanKey(ctx), span);
    },

    afterCall(ctx) {
      const key = spanKey(ctx);
      const span = activeSpans.get(key);
      if (!span) return;
      activeSpans.delete(key);

      if (ctx.durationMs !== undefined) {
        span.setAttribute('torque.duration_ms', ctx.durationMs);
      }
      span.setStatus({ code: 1 }); // SpanStatusCode.OK
      span.end();
    },

    errorCall(ctx) {
      const key = spanKey(ctx);
      const span = activeSpans.get(key);
      if (!span) return;
      activeSpans.delete(key);

      if (ctx.error) {
        span.setAttribute('error.message', ctx.error.message ?? String(ctx.error));
        span.setAttribute('error.type', ctx.error.name ?? 'Error');
      }
      span.setStatus({ code: 2, message: ctx.error?.message }); // SpanStatusCode.ERROR
      span.end();
    },
  };
}

// Static no-op functions for default/passthrough use
function beforeCall(_ctx) {}
function afterCall(_ctx) {}

export const spanOnInterfaceCall = {
  create,
  beforeCall,
  afterCall,
};
