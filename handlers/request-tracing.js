/**
 * @torquedev/ext-otel — request-tracing handler
 *
 * Ensures every request has a traceable ID by reading or generating
 * an X-Request-Id, then propagating it (and a trace ID) as response headers.
 */
import { randomUUID } from 'node:crypto';

/**
 * @returns {(ctx: object) => void} handler function
 */
export default function requestTracing() {
  return function handler(ctx) {
    const { req, res } = ctx;

    // Prefer existing request ID from incoming headers
    const requestId =
      req?.headers?.['x-request-id'] || randomUUID();

    // Trace ID mirrors the request ID for simple correlation
    const traceId = randomUUID();

    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Trace-Id', traceId);

    // Also expose on ctx for downstream handlers
    ctx.requestId = requestId;
    ctx.traceId = traceId;
  };
}
